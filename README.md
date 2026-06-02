# OPN DeFi Hub

A decentralized finance (DeFi) application built for the **OPN Chain** testnet.

## Features

- **Swap** - Token swapping interface with real-time price quotes
- **Faucet** - Get free OPN testnet tokens for development
- **Yield** - Stake OPN tokens and provide liquidity to earn rewards
- **Explorer** - View blocks, transactions, and search the OPN Chain

## Network Configuration

| Property | Value |
|----------|-------|
| Network Name | OPN Testnet |
| Chain ID | 984 |
| RPC URL | https://testnet-rpc.iopn.tech |
| Explorer | https://testnet.iopn.tech |
| Faucet | https://faucet.iopn.tech |
| Currency | OPN |

## Getting Started

### Prerequisites

- [MetaMask](https://metamask.io/) browser extension
- OPN testnet tokens (get from faucet)

### Adding OPN Testnet to MetaMask

1. Open MetaMask
2. Go to Settings > Networks > Add Network
3. Enter the following details:
   - Network Name: OPN Testnet
   - RPC URL: https://testnet-rpc.iopn.tech
   - Chain ID: 984
   - Currency Symbol: OPN
   - Block Explorer: https://testnet.iopn.tech

### Running Locally

```bash
git clone https://github.com/yourusername/opn-defi-hub.git
cd opn-defi-hub
# Serve with any static file server
npx serve .
# or
python -m http.server 8000
```

Open `http://localhost:8000` in your browser.

### Deploy to GitHub Pages

1. Push to GitHub
2. Go to Settings > Pages
3. Select "Deploy from a branch"
4. Choose `main` branch and `/ (root)` folder
5. Save

## Tech Stack

- HTML5 / CSS3 / Vanilla JavaScript
- [ethers.js](https://docs.ethers.org/) v6 for blockchain interaction
- OPN Chain (EVM-compatible L1)

## License

MIT
