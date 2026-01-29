import { ed25519 } from '@noble/curves/ed25519';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import bs58 from 'bs58';
import { ethers } from 'ethers';
import type { FC } from 'react';
import React, { useCallback, useEffect, useState } from 'react';
import { fetchTokenBalances, fireErrorToaster, fireSuccessToaster } from '../utils/commonFunction';
import { useBalance } from './BalanceProvider';
import Loader from './Loader';
import { Connection } from '@solana/web3.js';

const Detail: FC = () => {
    const { balance, setBalance, ETHBalance, setETHBalance, otherBalance, setOtherBalance } = useBalance();
    const [cluster, setCluster] = useState<string | null>(null);
    const [wrongNetwork, setWrongNetwork] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const { publicKey, disconnect, signMessage } = useWallet();
    const { connection } = useConnection();
    const [signedMessage, setSignedMessage] = React.useState<string>('');
    // const [EthAddress, setEthAddress] = React.useState<string>('');

    const switchToDevnet = () => {
        setCluster('devnet');  // Update cluster to devnet
        setWrongNetwork(false);  // Correct network, no issue anymore
    };

    const handleDisconnect = async () => {
        try {
            await disconnect()
        } catch (error) {

        }
    }

    const onClick = useCallback(async () => {
        try {
            if (!publicKey) throw new Error('Wallet not connected!');
            if (!signMessage) throw new Error('Wallet does not support message signing!');


            const message = new TextEncoder().encode(
                `${window.location.host
                } wants you to sign in with your Solana account:\n${publicKey.toBase58()}\n\nPlease sign in.`
            );
            const signature = await signMessage(message);

            if (!ed25519.verify(signature, message, publicKey.toBytes())) throw new Error('Message signature invalid!');
            const signedMessageString = `${bs58.encode(signature)}`;
            setSignedMessage(signedMessageString);
            fireSuccessToaster(`Message signature: ${bs58.encode(signature)}`);
        } catch (error: any) {
            fireErrorToaster(`Sign Message failed: ${error?.message}`);
        }
    }, [publicKey, signMessage]);

    const fetchBalance = async () => {
        if (publicKey) {
            const balanceLamports = await connection.getBalance(publicKey);

            setBalance(balanceLamports / 1e9); // Convert lamports to SOL
        }
    };

    const fetchEthBalance = async () => {
        try {
            // Use the Phantom Ethereum provider if supported
            const provider = new ethers.providers.Web3Provider((window as any)?.phantom?.ethereum);
            const ethAddress = publicKey?.toString(); // Replace with the correct format if needed
            if (ethAddress) {
                const signer = provider.getSigner();

                // Fetch the balance using the wallet address directly (not using ENS)
                const address = await signer.getAddress(); // Get the Ethereum address of the connected wallet
                const balance = await provider.getBalance(address);

                const balanceInEth = Number(ethers.utils.formatEther(balance))
                if (balanceInEth) {
                    setETHBalance(balanceInEth)
                }

            }
            //   setBalance(balanceInEth);
        } catch (error) {
            console.error('Failed to fetch balance:', error);
        }
    };

    const detectCluster = () => {
        const endpoint = connection.rpcEndpoint;
        if (endpoint.includes('devnet')) {
            setCluster('Devnet');
            setWrongNetwork(false)
        } else if (endpoint.includes('mainnet-beta')) {
            setCluster('Mainnet Beta');
            setWrongNetwork(true);
        } else if (endpoint.includes('testnet')) {
            setCluster('Testnet');
            setWrongNetwork(true);
        } else {
            setCluster('Unknown Cluster');
            setWrongNetwork(true);
        }
    };

    const getAllTokenBalance = async () => {
        const balances = await fetchTokenBalances(publicKey)
        setOtherBalance(balances)

    }

    const getAllData = async () => {
        await fetchEthBalance()
        await fetchBalance();
        detectCluster();
        await getAllTokenBalance()
    }

    useEffect(() => {
        setLoading(true)
        getAllData()
    }, [publicKey, connection]);

    useEffect(() => {
        setLoading(false)
    }, [balance, ETHBalance, otherBalance])


    return (
        <>
            <div className='flex justify-center mt-10'>
                {publicKey && <div className='border border-gray-200 rounded-xl  shadow-gray-500 shadow-xl p-3'>
                    {loading ? <div className='h-48 w-[30rem] flex justify-center items-center'><Loader size='40px' stroke='gray' /></div> :
                        publicKey && (
                            <>
                                <p className='text-left'> <span className='font-medium text-lg'> Wallet Address: </span>{publicKey.toBase58()}</p>
                                {/* <p className='text-left'> <span className='font-medium text-lg'> ETH Wallet Address: </span>{EthAddress}</p> */}
                                <p className='text-left'> <span className='font-medium text-lg'>Balance :</span>  {balance} SOL</p>
                                <p className='text-left'> <span className='font-medium text-lg'>ETH Balance :</span>  {ETHBalance ?? 0} ETH</p>
                                {otherBalance?.map((item) => {
                                    return <p className='text-left'> <span className='font-medium text-lg' key={item.name}>{item.name}: </span> {item.balance}</p>
                                })}
                                <p className='text-left'> <span className='font-medium text-lg'>Chain/Cluster:  </span>{cluster}</p>
                                {signedMessage && <p className='text-left'> <span className='font-medium text-lg'>Signed Message:</span>{signedMessage}</p>}
                                <div className='mt-5 flex'>
                                    <button onClick={handleDisconnect} className='bg-[#9c27b0] py-2 px-4 rounded-lg text-white mt-5'>Disconnect</button>
                                    <button className='bg-[#9c27b0] py-2 px-4 rounded-lg text-white mt-5 mx-2' onClick={onClick} disabled={!publicKey || !signMessage}>
                                        Sign Message
                                    </button>

                                </div>
                            </>
                        )}
                    {/* {wrongNetwork && (
                <div>
                <p style={{ color: 'red' }}>You are connected to the wrong network!</p>
                <button className='p-3 rounded-lg' onClick={switchToDevnet} style={{ backgroundColor: 'red', color: 'white' }}>
                Switch to Devnet
                </button>
                </div>
                )} */}
                </div >}
            </div>
            {/* <div className='mt-10'>
                {publicKey && <TransactionHistory publicKey={publicKey} />}
            </div> */}
        </>
    )
}

export default Detail