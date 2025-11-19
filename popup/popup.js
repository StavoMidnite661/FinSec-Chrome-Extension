import { config } from './config.js';

document.addEventListener('DOMContentLoaded', () => {
  const elements = {
    connectButton: document.getElementById('connectButton'),
    payButton: document.getElementById('payButton'),
    authSection: document.getElementById('auth-section'),
    userSection: document.getElementById('user-section'),
    paymentSection: document.getElementById('payment-section'),
    separator: document.getElementById('separator'),
    userAddressSpan: document.getElementById('userAddress'),
    merchantNameSpan: document.getElementById('merchantName'),
    paymentAmountSpan: document.getElementById('paymentAmount'),
    paymentCurrencySpan: document.getElementById('paymentCurrency'),
    statusMessage: document.getElementById('statusMessage')
  };

  const contractABI = [
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "initialOwner",
          "type": "address"
        }
      ],
      "stateMutability": "nonpayable",
      "type": "constructor"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "user",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "sovrcr1Amount",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "retailerId",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "bytes32",
          "name": "transactionRef",
          "type": "bytes32"
        },
        {
          "indexed": false,
          "internalType": "bytes",
          "name": "base64Metadata",
          "type": "bytes"
        }
      ],
      "name": "POSPurchase",
      "type": "event"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "sovrcr1Amount",
          "type": "uint256"
        },
        {
          "internalType": "string",
          "name": "retailerId",
          "type": "string"
        },
        {
          "internalType": "bytes",
          "name": "base64Metadata",
          "type": "bytes"
        }
      ],
      "name": "approveAndBurn",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    }
  ];

  let provider;
  let signer;
  let contract;
  let currentTransaction = null;
  let userAddress = null;

  async function connectWallet() {
    elements.connectButton.disabled = true;
    elements.statusMessage.textContent = 'Connecting to wallet...';
    try {
      if (window.ethereum) {
        provider = new ethers.providers.Web3Provider(window.ethereum);
        await provider.send("eth_requestAccounts", []);
        signer = provider.getSigner();
        userAddress = await signer.getAddress();
        contract = new ethers.Contract(config.contractAddress, contractABI, signer);
        updateUI(true);
        elements.statusMessage.textContent = 'Wallet connected successfully!';
      } else {
        throw new Error('MetaMask is not installed.');
      }
    } catch (error) {
      elements.statusMessage.textContent = `Connection failed: ${error.message}`;
      console.error("Wallet connection failed:", error);
      updateUI(false);
    } finally {
      elements.connectButton.disabled = false;
    }
  }

  function updateUI(isConnected) {
    if (isConnected) {
      elements.authSection.style.display = 'none';
      elements.userSection.style.display = 'block';
      elements.separator.style.display = 'block';
      elements.userAddressSpan.textContent = `${userAddress.substring(0, 6)}...${userAddress.substring(userAddress.length - 4)}`;
      elements.paymentSection.style.display = currentTransaction ? 'block' : 'none';
      elements.payButton.disabled = !currentTransaction;
    } else {
      elements.authSection.style.display = 'block';
      elements.userSection.style.display = 'none';
      elements.paymentSection.style.display = 'none';
      elements.separator.style.display = 'none';
      elements.payButton.disabled = true;
    }
  }

  elements.connectButton.addEventListener('click', connectWallet);

  elements.payButton.addEventListener('click', async () => {
    if (!currentTransaction || !contract) {
      elements.statusMessage.textContent = 'No payment details or contract available.';
      return;
    }

    elements.payButton.disabled = true;
    elements.statusMessage.textContent = 'Initiating payment... Please approve in your wallet.';

    try {
      const amountInWei = ethers.utils.parseUnits(currentTransaction.amount.toString(), 18);
      const retailerId = currentTransaction.merchantName;
      const metadata = btoa(JSON.stringify({ timestamp: new Date().toISOString() }));

      const tx = await contract.approveAndBurn(amountInWei, retailerId, ethers.utils.toUtf8Bytes(metadata));
      elements.statusMessage.textContent = `Transaction sent! Waiting for confirmation... (tx: ${tx.hash.substring(0, 10)}...)`;

      await tx.wait();

      elements.statusMessage.textContent = 'Payment successful!';
      elements.paymentSection.style.display = 'none';
      currentTransaction = null;

    } catch (error) {
      console.error("Payment failed:", error);
      elements.statusMessage.textContent = `Payment failed: ${error.message}`;
      elements.payButton.disabled = false;
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "checkoutDetected") {      
      if (!message.data || typeof message.data.amount !== 'number' || !message.data.currency || !message.data.merchantName) {
        console.error("Invalid or incomplete checkout data received from content script:", message.data);
        elements.statusMessage.textContent = 'Error reading payment details from page.';
        currentTransaction = null;
        updateUI(userAddress);
        sendResponse({ status: "error", message: "Invalid checkout data." });
        return;
      }

      currentTransaction = message.data;
      elements.merchantNameSpan.textContent = currentTransaction.merchantName;
      elements.paymentAmountSpan.textContent = currentTransaction.amount.toFixed(2);
      elements.paymentCurrencySpan.textContent = currentTransaction.currency;
      elements.statusMessage.textContent = 'Payment details ready for confirmation.';
      
      updateUI(userAddress);

      console.log("Received checkout details in popup:", currentTransaction);
      sendResponse({ status: "success", message: "Popup updated with checkout details." });
    }
    return true;
  });

  // Initial UI check on popup open
  if (window.ethereum && window.ethereum.selectedAddress) {
    connectWallet();
  } else {
    updateUI(false);
  }
});
