import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { ConnectionProvider, useWallet, WalletProvider } from '@solana/wallet-adapter-react';
import { useWalletModal, WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { UnsafeBurnerWalletAdapter } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';
import React, { createContext, FC, ReactNode, useMemo, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import { AutoConnectProvider } from './component/AutoConnectProvider';
import { BalanceProvider } from './component/BalanceProvider';
import SendMultiTransaction from './component/SendMultiTransaction';

require('./App.css');
require('@solana/wallet-adapter-react-ui/styles.css');
require('react-toastify/dist/ReactToastify.css');

interface BalanceContextType {
  balance: number | null;
  setBalance: React.Dispatch<React.SetStateAction<number | null>>;
}

export const BalanceContext = createContext<BalanceContextType | undefined>(undefined);

const App: FC = () => {
  const [balance, setBalance] = useState<number | null>(null)

  return (
    <Context>
      <BalanceProvider>
        <Content />
      </BalanceProvider>
    </Context>
  );
};
export default App;

const Context: FC<{ children: ReactNode }> = ({ children }) => {
  // The network can be set to 'devnet', 'testnet', or 'mainnet-beta'.
  const network = WalletAdapterNetwork.Devnet;


  // You can also provide a custom RPC endpoint.
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);

  const wallets = useMemo(
    () => [new UnsafeBurnerWalletAdapter()],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [network]
  );


  return (
    <AutoConnectProvider>
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider wallets={wallets} autoConnect>
          <WalletModalProvider>{children}</WalletModalProvider>
          <ToastContainer />
        </WalletProvider>
      </ConnectionProvider>
    </AutoConnectProvider>
  );
};

const Content: FC = () => {
  const { setVisible } = useWalletModal();
  const { connected, disconnect } = useWallet();

  const handleClick = () => {
    if (!connected) {
      setVisible(true); // Open the modal
    } else {
      disconnect()
    }
  };
  const checkWallet = () => {
    if (window.solana) {
      console.log("Phantom Wallet is installed!");
    } else {
      // alert("Phantom Wallet not found. Please install it!");
      // Optionally redirect the user to the Phantom Wallet installation page
      window.open("https://phantom.app/", "_blank");
    }
  };
  return (
    <div className='container mx-auto p-4'>
      <div className="border border-black p-5 rounded-2xl">
        <div className='mt-5'>
          {
            window.solana ? <button
              onClick={handleClick}
              className="px-4 py-2 text-white bg-purple-600 rounded-md hover:bg-purple-700"
            >
              {connected ? "Disconnect Wallet" : "Connect Wallet"}
            </button> :
              <button className="px-4 py-2 text-white bg-purple-600 rounded-md hover:bg-purple-700" onClick={checkWallet}>Install Wallet</button>
          }
        </div>
        <div className='mt-5'>
          {/* <SendTransaction /> */}
          {/* <SendOtherToken /> */}
          <SendMultiTransaction />
        </div>

      </div>

    </div>

  );
};