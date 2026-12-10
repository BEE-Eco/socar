# SOCAR (SCR)

BEP-20 token on BNB Smart Chain, issued by Bee Eco.

| | |
|---|---|
| Name | SOCAR |
| Symbol | SCR |
| Decimals | 18 |
| Initial supply | 1,000,000 SCR |
| Network | BNB Smart Chain (chain ID 56) |
| Contract | [`0xAfb7f0B120321608Db7a1df5eEe4de3E795b28dA`](https://bscscan.com/address/0xafb7f0b120321608db7a1df5eee4de3e795b28da#code) |
| Pool | PancakeSwap V2 SCR/USDT, [`0x2a52b0D6EeCc315327B58387104B37a66579aC6E`](https://bscscan.com/address/0x2a52b0D6EeCc315327B58387104B37a66579aC6E) |
| Website | https://www.beeeco.co |

## Source code

`Socar.sol` is the contract source. The contract is verified on BscScan (exact match).

- Solidity `^0.8.20`, compiled with 0.8.34, optimizer enabled, 200 runs
- Built on OpenZeppelin Contracts v5 (`ERC20`, `ERC20Burnable`, `AccessControl`, `Pausable`)
- License: MIT

## What the contract can do

All of the following is in the verified source. Settings are publicly readable and changes are emitted as events.

- **Roles.** `DEFAULT_ADMIN_ROLE` (grant and revoke roles), `MINTER_ROLE`, `MANAGER_ROLE` (whitelist, limits, tax, blacklist, cooldown) and `PAUSER_ROLE`. At deployment all four roles are held by the deployer wallet.
- **Mint.** `MINTER_ROLE` can mint new tokens. There is no supply cap in the contract.
- **Burn.** Any holder can burn their own tokens.
- **Swap tax.** Applied only to transfers to or from a pool address. The cap is fixed in code at 10% (`MAX_SWAP_TAX_BPS`). Collected tax goes to `taxWallet`. Mint and burn are exempt.
- **Launch tax.** After `startLaunch()` (callable once) an extra tax applies for a limited time. Caps in code: 25% extra, 600 seconds.
- **Whitelist mode.** When enabled, only whitelisted addresses can send or receive.
- **Blacklist.** `MANAGER_ROLE` can block addresses from sending and receiving.
- **Limits.** Optional maximum transaction and wallet amounts; a per-wallet pool cooldown with a cap of 300 seconds.
- **Pause.** `PAUSER_ROLE` can pause and unpause all transfers.

Anyone can read the current values (`swapTaxBps`, `whitelistEnabled`, `paused`, `taxWallet`, and so on) on BscScan under *Read Contract*.

## Files

- `Socar.sol`: contract source
- `logo-256.png`: token logo (256×256)

## Disclaimer

This repository documents a smart contract. It is not investment advice.
