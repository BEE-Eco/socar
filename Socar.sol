// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

interface IPancakeFactory {
    function getPair(address tokenA, address tokenB) external view returns (address);
    function createPair(address tokenA, address tokenB) external returns (address);
}

/// @title SOCAR (SCR)
/// @notice BEP-20 token. Baslangic arzi 1.000.000 SCR, deploy eden cuzdana gider.
///
/// Yetkiler (AccessControl rolleri):
///  - DEFAULT_ADMIN_ROLE : rol verme/alma. Ileride yeni cuzdan eklemek icin bunu kullan.
///  - MINTER_ROLE        : yeni token basma (ust sinir YOK).
///  - MANAGER_ROLE       : beyaz liste ve limit ayarlari.
///  - PAUSER_ROLE        : tum transferleri durdurma / devam ettirme.
///
/// Burn: herkes kendi bakiyesini yakabilir (burn), izin verdigi miktari
/// baskasi yakabilir (burnFrom). Rol gerekmez.
///
/// Swap vergisi: yalnizca havuz (pair) adresine giden/gelen alim-satimlarda kesilir.
/// Tavan kodda sabit: en fazla %10 (MAX_SWAP_TAX_BPS). Baslangic %10, MANAGER_ROLE
/// tavan altinda istedigi gibi indirip yukseltebilir. Kesilen vergi taxWallet'a gider;
/// baslangicta owner (deploy eden) cuzdanidir, sonra setTaxWallet ile degistirilebilir. Mint ve burn vergiden muaf.
///
/// Otomatik havuz: deploy sirasinda factory ve WBNB adresi verilirse SCR/WBNB havuzu
/// olusturulur (varsa kullanilir), otomatik olarak havuz, beyaz liste ve limit muafi
/// isaretlenir. factory sifir adres verilirse bu adim atlanir, havuz setPair ile elle isaretlenir.
///
/// Acilis vergisi: MANAGER_ROLE startLaunch() ile baslatinca, launchTaxSeconds boyunca
/// (tavan 600 sn) swap vergisinin ustune launchTaxBps eklenir (tavan %25). startLaunch
/// yalnizca bir kez cagrilabilir; sure bitince ek vergi kendiliginden kalkar.
///
/// Bot korumasi: (1) MANAGER_ROLE bot adreslerini kara listeye alabilir (blocked);
/// kara listedeki adres gonderemez/alamaz. (2) Havuz islemlerinde cuzdan basi bekleme
/// suresi (cooldown), tavan 300 sn. Limit muafi adresler beklemeden muaftir.
/// Ek olarak beyaz liste, max islem ve max cuzdan limitleri de bot onlemidir.
///
/// Su an dort rolun hepsi deploy eden tek cuzdandadir.
/// Tum ayarlar public okunabilir ve her degisiklik event olarak kaydedilir.
contract Socar is ERC20, ERC20Burnable, AccessControl, Pausable {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant MANAGER_ROLE = keccak256("MANAGER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    /// @notice Vergi tavani (baz puan). 1000 = %10. Degistirilemez.
    uint256 public constant MAX_SWAP_TAX_BPS = 1000;
    /// @notice Guncel swap vergisi (baz puan). 1000 = %10, 0 = vergi yok.
    uint256 public swapTaxBps = 1000;
    /// @notice Kesilen verginin gittigi cuzdan.
    address public taxWallet;
    /// @notice Acilis ek vergisi tavani (baz puan). 2500 = %25. Degistirilemez.
    uint256 public constant MAX_LAUNCH_TAX_BPS = 2500;
    /// @notice Acilis ek vergisi suresi tavani (sn). Degistirilemez.
    uint256 public constant MAX_LAUNCH_SECONDS = 600;
    /// @notice Acilis doneminde swap vergisinin ustune eklenen oran (baz puan).
    uint256 public launchTaxBps = 2000;
    /// @notice Acilis ek vergisinin suresi (sn).
    uint256 public launchTaxSeconds = 300;
    /// @notice startLaunch cagrildigi an (0 = henuz baslamadi).
    uint256 public launchStartedAt;
    /// @notice Havuz (DEX pair) adresleri. Bunlara giden/gelen transferler vergilenir.
    mapping(address => bool) public isPair;
    /// @notice Vergiden muaf adresler.
    mapping(address => bool) public taxExempt;

    /// @notice Kara listedeki (bot) adresler gonderemez ve alamaz.
    mapping(address => bool) public blocked;
    /// @notice Ayni cuzdanin iki havuz islemi arasindaki bekleme (sn). 0 = kapali.
    uint256 public tradeCooldown;
    /// @notice Bekleme suresi tavani (sn). Degistirilemez.
    uint256 public constant MAX_COOLDOWN = 300;
    mapping(address => uint256) public lastTradeAt;

    /// @notice Aciksa yalnizca beyaz listedeki cuzdanlar alip gonderebilir.
    bool public whitelistEnabled = true;
    /// @notice Islem basina azami miktar. 0 = limit yok.
    uint256 public maxTxAmount;
    /// @notice Cuzdan basina azami bakiye. 0 = limit yok.
    uint256 public maxWalletAmount;

    mapping(address => bool) public whitelisted;
    mapping(address => bool) public limitExempt;

    event WhitelistEnabledChanged(bool enabled);
    event WhitelistUpdated(address indexed account, bool status);
    event LimitsChanged(uint256 maxTxAmount, uint256 maxWalletAmount);
    event LimitExemptUpdated(address indexed account, bool status);
    event SwapTaxChanged(uint256 swapTaxBps);
    event TaxWalletChanged(address indexed wallet);
    event PairUpdated(address indexed pair, bool status);
    event TaxExemptUpdated(address indexed account, bool status);
    event LaunchTaxChanged(uint256 launchTaxBps, uint256 launchTaxSeconds);
    event LaunchStarted(uint256 startedAt);
    event BlockedUpdated(address indexed account, bool status);
    event TradeCooldownChanged(uint256 seconds_);

    /// @notice Otomatik isaretlenen SCR/WBNB havuzu (yoksa sifir adres).
    address public autoPair;

    /// @param factory PancakeSwap V2 factory adresi (0 = otomatik havuz kapali).
    /// @param wbnb    WBNB token adresi.
    constructor(address factory, address wbnb) ERC20("SOCAR", "SCR") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
        _grantRole(MANAGER_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);

        // Mint'ten once deploy eden cuzdan beyaz listeye ve limit muafiyetine girer.
        whitelisted[msg.sender] = true;
        limitExempt[msg.sender] = true;
        emit WhitelistUpdated(msg.sender, true);
        emit LimitExemptUpdated(msg.sender, true);

        taxWallet = msg.sender;
        taxExempt[msg.sender] = true;
        emit TaxWalletChanged(msg.sender);
        emit TaxExemptUpdated(msg.sender, true);

        if (factory != address(0)) {
            address pair = IPancakeFactory(factory).getPair(address(this), wbnb);
            if (pair == address(0)) pair = IPancakeFactory(factory).createPair(address(this), wbnb);
            autoPair = pair;
            isPair[pair] = true;
            whitelisted[pair] = true;
            limitExempt[pair] = true;
            emit PairUpdated(pair, true);
            emit WhitelistUpdated(pair, true);
            emit LimitExemptUpdated(pair, true);
        }

        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }

    // ---------------------------------------------------------------
    // Mint
    // ---------------------------------------------------------------

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }

    // ---------------------------------------------------------------
    // Durdurma
    // ---------------------------------------------------------------

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    // ---------------------------------------------------------------
    // Beyaz liste
    // ---------------------------------------------------------------

    function setWhitelistEnabled(bool enabled) external onlyRole(MANAGER_ROLE) {
        whitelistEnabled = enabled;
        emit WhitelistEnabledChanged(enabled);
    }

    function setWhitelist(address[] calldata accounts, bool status) external onlyRole(MANAGER_ROLE) {
        for (uint256 i = 0; i < accounts.length; i++) {
            whitelisted[accounts[i]] = status;
            emit WhitelistUpdated(accounts[i], status);
        }
    }

    // ---------------------------------------------------------------
    // Limitler
    // ---------------------------------------------------------------

    function setLimits(uint256 newMaxTxAmount, uint256 newMaxWalletAmount) external onlyRole(MANAGER_ROLE) {
        maxTxAmount = newMaxTxAmount;
        maxWalletAmount = newMaxWalletAmount;
        emit LimitsChanged(newMaxTxAmount, newMaxWalletAmount);
    }

    function setLimitExempt(address account, bool status) external onlyRole(MANAGER_ROLE) {
        limitExempt[account] = status;
        emit LimitExemptUpdated(account, status);
    }

    // ---------------------------------------------------------------
    // Swap vergisi
    // ---------------------------------------------------------------

    function setSwapTax(uint256 newBps) external onlyRole(MANAGER_ROLE) {
        require(newBps <= MAX_SWAP_TAX_BPS, "SOCAR: tax above cap");
        swapTaxBps = newBps;
        emit SwapTaxChanged(newBps);
    }

    function setTaxWallet(address wallet) external onlyRole(MANAGER_ROLE) {
        require(wallet != address(0), "SOCAR: zero address");
        taxWallet = wallet;
        emit TaxWalletChanged(wallet);
    }

    function setLaunchTax(uint256 newBps, uint256 newSeconds) external onlyRole(MANAGER_ROLE) {
        require(newBps <= MAX_LAUNCH_TAX_BPS, "SOCAR: launch tax above cap");
        require(newSeconds <= MAX_LAUNCH_SECONDS, "SOCAR: launch time above cap");
        require(launchStartedAt == 0, "SOCAR: launch already started");
        launchTaxBps = newBps;
        launchTaxSeconds = newSeconds;
        emit LaunchTaxChanged(newBps, newSeconds);
    }

    function startLaunch() external onlyRole(MANAGER_ROLE) {
        require(launchStartedAt == 0, "SOCAR: launch already started");
        launchStartedAt = block.timestamp;
        emit LaunchStarted(block.timestamp);
    }

    function setPair(address pair, bool status) external onlyRole(MANAGER_ROLE) {
        isPair[pair] = status;
        emit PairUpdated(pair, status);
    }

    function setTaxExempt(address account, bool status) external onlyRole(MANAGER_ROLE) {
        taxExempt[account] = status;
        emit TaxExemptUpdated(account, status);
    }

    // ---------------------------------------------------------------
    // Bot korumasi
    // ---------------------------------------------------------------

    function setBlocked(address[] calldata accounts, bool status) external onlyRole(MANAGER_ROLE) {
        for (uint256 i = 0; i < accounts.length; i++) {
            blocked[accounts[i]] = status;
            emit BlockedUpdated(accounts[i], status);
        }
    }

    function setTradeCooldown(uint256 secs) external onlyRole(MANAGER_ROLE) {
        require(secs <= MAX_COOLDOWN, "SOCAR: cooldown above cap");
        tradeCooldown = secs;
        emit TradeCooldownChanged(secs);
    }

    // ---------------------------------------------------------------
    // Transfer kurallari (mint, burn ve transfer hepsi buradan gecer)
    // ---------------------------------------------------------------

    function _update(address from, address to, uint256 value) internal override {
        require(!paused(), "SOCAR: transfers paused");

        if (from != address(0)) require(!blocked[from], "SOCAR: sender blocked");
        if (to != address(0)) require(!blocked[to], "SOCAR: recipient blocked");

        if (whitelistEnabled) {
            if (from != address(0)) require(whitelisted[from], "SOCAR: sender not whitelisted");
            // Mint (from == 0) beyaz listeden muaf: alici listede olmasa da mint calisir.
            if (from != address(0) && to != address(0)) require(whitelisted[to], "SOCAR: recipient not whitelisted");
        }

        // Limitler sadece normal transferlere uygulanir (mint/burn haric).
        if (from != address(0) && to != address(0)) {
            if (maxTxAmount != 0 && !limitExempt[from] && !limitExempt[to]) {
                require(value <= maxTxAmount, "SOCAR: exceeds max tx amount");
            }
            if (maxWalletAmount != 0 && !limitExempt[to]) {
                require(balanceOf(to) + value <= maxWalletAmount, "SOCAR: exceeds max wallet amount");
            }
        }

        // Bekleme suresi: havuzla islem yapan cuzdan icin (mint/burn haric).
        if (from != address(0) && to != address(0) && tradeCooldown != 0 && (isPair[from] || isPair[to])) {
            address trader = isPair[from] ? to : from;
            if (!isPair[trader] && !limitExempt[trader]) {
                require(block.timestamp >= lastTradeAt[trader] + tradeCooldown, "SOCAR: cooldown active");
                lastTradeAt[trader] = block.timestamp;
            }
        }

        // Swap vergisi: yalnizca havuza giden/gelen normal transferler (mint/burn haric).
        uint256 rate = swapTaxBps;
        if (launchStartedAt != 0 && block.timestamp < launchStartedAt + launchTaxSeconds) {
            rate += launchTaxBps;
        }
        if (
            from != address(0) && to != address(0) && rate != 0 &&
            (isPair[from] || isPair[to]) && !taxExempt[from] && !taxExempt[to]
        ) {
            uint256 fee = (value * rate) / 10_000;
            if (fee > 0) {
                super._update(from, taxWallet, fee);
                value -= fee;
            }
        }

        super._update(from, to, value);
    }
}
