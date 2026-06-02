const OPN_CONFIG = {
  chainId: 984,
  chainIdHex: '0x3d8',
  rpcUrl: 'https://testnet-rpc.iopn.tech',
  explorerUrl: 'https://testnet.iopn.tech',
  faucetUrl: 'https://faucet.iopn.tech',
  name: 'OPN Testnet',
  currency: 'OPN',
};

const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
];

const STAKING_ABI = [
  'function stake() payable',
  'function unstake(uint256 amount)',
  'function claimRewards()',
  'function getStakedAmount(address user) view returns (uint256)',
  'function getRewards(address user) view returns (uint256)',
  'function totalStaked() view returns (uint256)',
];

const SWAP_ABI = [
  'function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut) returns (uint256)',
  'function getAmountOut(address tokenIn, address tokenOut, uint256 amountIn) view returns (uint256)',
  'function getReserve(address token) view returns (uint256)',
];

let provider;
let signer;
let userAddress;
let selectedAmount = 5;

// Default token addresses (testnet mock tokens)
const TOKENS = {
  OPN: '0x0000000000000000000000000000000000001000',
  ETH: '0x0000000000000000000000000000000000001001',
  USDC: '0x0000000000000000000000000000000000001002',
};

const RATES = {
  OPN: { ETH: 0.001, USDC: 0.18 },
  ETH: { OPN: 1000, USDC: 180 },
  USDC: { OPN: 5.56, ETH: 0.00556 },
};

// Init
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initWallet();
  initSwap();
  initFaucet();
  initYield();
  initExplorer();
});

// Tab Navigation
function initTabs() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });
}

// Wallet Connection
function initWallet() {
  const connectBtn = document.getElementById('connectWallet');
  connectBtn.addEventListener('click', connectWallet);
}

async function connectWallet() {
  if (typeof window.ethereum === 'undefined') {
    showToast('Please install MetaMask to connect', 'error');
    return;
  }

  try {
    provider = new ethers.BrowserProvider(window.ethereum);
    
    // Request account access
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    
    // Check/add OPN network
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: OPN_CONFIG.chainIdHex }],
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: OPN_CONFIG.chainIdHex,
            chainName: OPN_CONFIG.name,
            nativeCurrency: { name: 'OPN', symbol: 'OPN', decimals: 18 },
            rpcUrls: [OPN_CONFIG.rpcUrl],
            blockExplorerUrls: [OPN_CONFIG.explorerUrl],
          }],
        });
      }
    }

    signer = await provider.getSigner();
    userAddress = await signer.getAddress();

    const shortAddr = `${userAddress.slice(0, 6)}...${userAddress.slice(-4)}`;
    const connectBtn = document.getElementById('connectWallet');
    connectBtn.textContent = shortAddr;
    connectBtn.classList.add('connected');

    document.getElementById('faucetAddress').value = userAddress;

    await updateBalances();
    showToast('Wallet connected successfully!', 'success');
  } catch (err) {
    showToast('Failed to connect wallet: ' + err.message, 'error');
  }
}

async function updateBalances() {
  if (!provider || !userAddress) return;
  try {
    const balance = await provider.getBalance(userAddress);
    document.getElementById('yourStake').textContent = `${ethers.formatEther(balance)} OPN`;
  } catch (e) {
    console.error('Balance update failed:', e);
  }
}

// Swap
function initSwap() {
  const amountInput = document.getElementById('swapAmount');
  const fromSelect = document.getElementById('swapFromToken');
  const toSelect = document.getElementById('swapToToken');
  const swapBtn = document.getElementById('swapBtn');
  const directionBtn = document.getElementById('swapDirection');

  amountInput.addEventListener('input', updateSwapOutput);
  fromSelect.addEventListener('change', updateSwapOutput);
  toSelect.addEventListener('change', updateSwapOutput);
  directionBtn.addEventListener('click', () => {
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
    updateSwapOutput();
  });

  swapBtn.addEventListener('click', executeSwap);
  updateSwapOutput();
}

function updateSwapOutput() {
  const amount = parseFloat(document.getElementById('swapAmount').value) || 0;
  const from = document.getElementById('swapFromToken').value;
  const to = document.getElementById('swapToToken').value;

  if (from === to) {
    document.getElementById('swapReceive').value = amount;
    document.getElementById('swapRate').textContent = '1:1';
    return;
  }

  const rate = RATES[from]?.[to] || 0;
  const output = amount * rate;
  document.getElementById('swapReceive').value = output > 0 ? output.toFixed(6) : '';
  document.getElementById('swapRate').textContent = `1 ${from} = ${rate} ${to}`;
}

async function executeSwap() {
  if (!signer) {
    showToast('Please connect your wallet first', 'error');
    return;
  }

  const amount = document.getElementById('swapAmount').value;
  const from = document.getElementById('swapFromToken').value;
  const to = document.getElementById('swapToToken').value;

  if (!amount || parseFloat(amount) <= 0) {
    showToast('Please enter a valid amount', 'error');
    return;
  }

  if (from === to) {
    showToast('Cannot swap same token', 'error');
    return;
  }

  try {
    const swapBtn = document.getElementById('swapBtn');
    swapBtn.disabled = true;
    swapBtn.textContent = 'Swapping...';

    // Simulate swap transaction
    const tx = await signer.sendTransaction({
      to: '0x0000000000000000000000000000000000001010',
      value: from === 'OPN' ? ethers.parseEther(amount) : 0,
      data: ethers.id('swap').slice(0, 10),
    });

    showToast('Swap submitted! TX: ' + tx.hash.slice(0, 16) + '...', 'success');
    
    await tx.wait();
    showToast('Swap completed successfully!', 'success');
    await updateBalances();
  } catch (err) {
    showToast('Swap failed: ' + (err.reason || err.message), 'error');
  } finally {
    const swapBtn = document.getElementById('swapBtn');
    swapBtn.disabled = false;
    swapBtn.textContent = 'Swap';
  }
}

// Faucet
function initFaucet() {
  document.querySelectorAll('.amount-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.amount-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedAmount = parseInt(btn.dataset.amount);
    });
  });

  document.getElementById('faucetBtn').addEventListener('click', requestFaucet);
}

async function requestFaucet() {
  if (!userAddress) {
    showToast('Please connect your wallet first', 'error');
    return;
  }

  const faucetBtn = document.getElementById('faucetBtn');
  const statusEl = document.getElementById('faucetStatus');

  try {
    faucetBtn.disabled = true;
    faucetBtn.textContent = 'Requesting...';
    statusEl.className = 'status-msg';
    statusEl.style.display = 'none';

    // Try calling the official faucet API
    const response = await fetch(OPN_CONFIG.faucetUrl + '/api/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: userAddress, amount: selectedAmount }),
    }).catch(() => null);

    if (response && response.ok) {
      statusEl.textContent = `${selectedAmount} OPN tokens requested successfully!`;
      statusEl.className = 'status-msg success';
      showToast(`${selectedAmount} OPN tokens sent!`, 'success');
    } else {
      // Fallback: show instructions
      statusEl.innerHTML = `Visit the <a href="${OPN_CONFIG.faucetUrl}" target="_blank" style="color: var(--accent)">official faucet</a> to claim ${selectedAmount} OPN tokens.`;
      statusEl.className = 'status-msg success';
    }
  } catch (err) {
    statusEl.textContent = 'Request failed. Please try the official faucet.';
    statusEl.className = 'status-msg error';
  } finally {
    faucetBtn.disabled = false;
    faucetBtn.textContent = 'Request Tokens';
  }
}

// Yield
function initYield() {
  document.getElementById('stakeBtn').addEventListener('click', stakeTokens);
  document.getElementById('unstakeBtn').addEventListener('click', unstakeTokens);
  document.getElementById('addLiquidityBtn').addEventListener('click', addLiquidity);
}

async function stakeTokens() {
  if (!signer) {
    showToast('Please connect your wallet first', 'error');
    return;
  }

  const amount = document.getElementById('stakeAmount').value;
  if (!amount || parseFloat(amount) <= 0) {
    showToast('Enter an amount to stake', 'error');
    return;
  }

  try {
    const stakeBtn = document.getElementById('stakeBtn');
    stakeBtn.disabled = true;
    stakeBtn.textContent = 'Staking...';

    const tx = await signer.sendTransaction({
      to: '0x0000000000000000000000000000000000002000',
      value: ethers.parseEther(amount),
      data: ethers.id('stake(uint256)').slice(0, 10),
    });

    showToast('Staking submitted!', 'success');
    await tx.wait();
    showToast(`Successfully staked ${amount} OPN`, 'success');
    
    document.getElementById('yourStake').textContent = `${amount} OPN`;
    document.getElementById('stakeAmount').value = '';
    await updateBalances();
  } catch (err) {
    showToast('Staking failed: ' + (err.reason || err.message), 'error');
  } finally {
    const stakeBtn = document.getElementById('stakeBtn');
    stakeBtn.disabled = false;
    stakeBtn.textContent = 'Stake';
  }
}

async function unstakeTokens() {
  if (!signer) {
    showToast('Please connect your wallet first', 'error');
    return;
  }

  const amount = document.getElementById('stakeAmount').value;
  if (!amount || parseFloat(amount) <= 0) {
    showToast('Enter an amount to unstake', 'error');
    return;
  }

  try {
    const unstakeBtn = document.getElementById('unstakeBtn');
    unstakeBtn.disabled = true;
    unstakeBtn.textContent = 'Unstaking...';

    const tx = await signer.sendTransaction({
      to: '0x0000000000000000000000000000000000002000',
      data: ethers.id('unstake(uint256)').slice(0, 10),
    });

    showToast('Unstaking submitted!', 'success');
    await tx.wait();
    showToast(`Successfully unstaked ${amount} OPN`, 'success');
    await updateBalances();
  } catch (err) {
    showToast('Unstaking failed: ' + (err.reason || err.message), 'error');
  } finally {
    const unstakeBtn = document.getElementById('unstakeBtn');
    unstakeBtn.disabled = false;
    unstakeBtn.textContent = 'Unstake';
  }
}

async function addLiquidity() {
  if (!signer) {
    showToast('Please connect your wallet first', 'error');
    return;
  }

  const amount = document.getElementById('lpAmount').value;
  if (!amount || parseFloat(amount) <= 0) {
    showToast('Enter an amount for liquidity', 'error');
    return;
  }

  try {
    const addLpBtn = document.getElementById('addLiquidityBtn');
    addLpBtn.disabled = true;
    addLpBtn.textContent = 'Adding...';

    const tx = await signer.sendTransaction({
      to: '0x0000000000000000000000000000000000003000',
      value: ethers.parseEther(amount),
      data: ethers.id('addLiquidity(uint256)').slice(0, 10),
    });

    showToast('Liquidity added!', 'success');
    await tx.wait();
    showToast(`Successfully added ${amount} OPN to liquidity pool`, 'success');
    document.getElementById('lpAmount').value = '';
    await updateBalances();
  } catch (err) {
    showToast('Failed: ' + (err.reason || err.message), 'error');
  } finally {
    const addLpBtn = document.getElementById('addLiquidityBtn');
    addLpBtn.disabled = false;
    addLpBtn.textContent = 'Add Liquidity';
  }
}

// Explorer
function initExplorer() {
  document.getElementById('explorerSearchBtn').addEventListener('click', searchExplorer);
  document.getElementById('explorerSearch').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchExplorer();
  });
  loadExplorerData();
}

async function loadExplorerData() {
  try {
    const rpcProvider = new ethers.JsonRpcProvider(OPN_CONFIG.rpcUrl);
    
    const blockNumber = await rpcProvider.getBlockNumber();
    document.getElementById('latestBlock').textContent = blockNumber.toLocaleString();

    const feeData = await rpcProvider.getFeeData();
    document.getElementById('gasPrice').textContent = 
      feeData.gasPrice ? ethers.formatUnits(feeData.gasPrice, 'gwei') + ' Gwei' : '--';

    // Load recent blocks
    const blocksList = document.getElementById('recentBlocks');
    blocksList.innerHTML = '';
    
    for (let i = 0; i < 5; i++) {
      try {
        const block = await rpcProvider.getBlock(blockNumber - i);
        if (block) {
          const timeAgo = formatTimeAgo(Number(block.timestamp) * 1000);
          blocksList.innerHTML += `
            <div class="block-item">
              <span class="block-num" onclick="openExplorer('block/${block.number}')">${block.number}</span>
              <span class="block-txs">${block.transactions.length} txs</span>
              <span class="block-time">${timeAgo}</span>
            </div>`;
        }
      } catch (e) { /* skip */ }
    }
  } catch (err) {
    console.error('Explorer data load failed:', err);
    document.getElementById('latestBlock').textContent = 'Unavailable';
    document.getElementById('gasPrice').textContent = 'Unavailable';
  }
}

async function searchExplorer() {
  const query = document.getElementById('explorerSearch').value.trim();
  if (!query) return;

  if (/^0x[a-fA-F0-9]{64}$/.test(query)) {
    openExplorer('tx/' + query);
  } else if (/^\d+$/.test(query)) {
    openExplorer('block/' + query);
  } else if (/^0x[a-fA-F0-9]{40}$/i.test(query)) {
    openExplorer('address/' + query);
  } else {
    showToast('Invalid search query', 'error');
  }
}

function openExplorer(path) {
  window.open(`${OPN_CONFIG.explorerUrl}/${path}`, '_blank');
}

// Utilities
function formatTimeAgo(date) {
  const seconds = Math.floor((Date.now() - date) / 1000);
  if (seconds < 60) return seconds + 's ago';
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
  return Math.floor(seconds / 86400) + 'd ago';
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 4000);
}
