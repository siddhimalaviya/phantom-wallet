import { Button } from '@mui/material';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import type { TransactionSignature } from '@solana/web3.js';
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import type { FC } from 'react';
import React, { useCallback, useEffect } from 'react';
import { useNotify } from './Notify';
import { addTokenToPhantom, fireErrorToaster, fireInfoToaster, fireSuccessToaster } from '../utils/commonFunction';
import { useBalance } from './BalanceProvider';
import Loader from './Loader';
import { ethers } from 'ethers';
import { base58 } from 'ethers/lib/utils';
import { ASSOCIATED_TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction, createTransferInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import Detail from './Detail';

export const SendTransaction: FC = () => {
    const { connection } = useConnection();
    const { publicKey, sendTransaction } = useWallet();
    const { balance, setBalance, setETHBalance } = useBalance();


    const notify = useNotify();

    const [receiverAddress, setReceiverAddress] = React.useState<string>('');
    const [receiverETHAddress, setReceiverETHAddress] = React.useState<string>('');
    const [amount, setAmount] = React.useState<number>(0.000001);
    const [ETHAmount, setETHAmount] = React.useState<string>('0.01');
    const [loading, setLoading] = React.useState<boolean>(false);
    const [ETHloading, setETHLoading] = React.useState<boolean>(false);
    const [isChecked, setIsChecked] = React.useState<boolean>(false);

    // const onClick = useCallback(async () => {
    //     let signature: TransactionSignature | undefined = undefined;
    //     setLoading(true)
    //     try {
    //         if (!publicKey) throw new Error('Wallet not connected!');
    //         const receiverPublicKey = new PublicKey(receiverAddress)

    //         const {
    //             context: { slot: minContextSlot },
    //             value: { blockhash, lastValidBlockHeight },
    //         } = await connection.getLatestBlockhashAndContext();

    //         const transaction = new Transaction({
    //             feePayer: publicKey,
    //             recentBlockhash: blockhash,
    //         }).add(
    //             SystemProgram.transfer({
    //                 fromPubkey: publicKey, // Sender's public key
    //                 toPubkey: receiverPublicKey, // Receiver's public key
    //                 lamports: 1 * 1e9, // Amount to transfer in lamports (1 SOL = 10^9 lamports)
    //             })
    //         );

    //         signature = await sendTransaction(transaction, connection, { minContextSlot });
    //         console.log(signature);

    //         notify('info', 'Transaction sent:', signature);
    //         await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature });
    //         fireSuccessToaster("Transaction Successful")
    //         setReceiverAddress('')
    //         notify('success', 'Transaction successful!', signature);
    //     } catch (error: any) {
    //         notify('error', `Transaction failed! ${error?.message}`, signature);
    //         fireErrorToaster("Transaction Failed")
    //     } finally {
    //         setLoading(false)
    //     }
    // }, [publicKey, connection, sendTransaction, notify]);

    const onClick = useCallback(async () => {
        setLoading(true);
        let signature: TransactionSignature | undefined = undefined;

        try {
            if (!publicKey) throw new Error("Wallet not connected!");
            if (!receiverAddress) throw new Error("Receiver address is required!");

            const receiverPublicKey = new PublicKey(receiverAddress);
            const mintPublicKey = new PublicKey('FiQgTEtYyJo4GqtBuT5EjBtw93f98HsfeAnsSr3EzjQw');

            // Fetch sender and receiver associated token accounts
            const senderTokenAccount = await getAssociatedTokenAddress(mintPublicKey, publicKey);
            const receiverTokenAccount = await getAssociatedTokenAddress(mintPublicKey, receiverPublicKey);

            console.log(receiverTokenAccount);

            // Ensure the latest blockhash
            const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');

            // Prepare transaction
            const transaction = new Transaction({
                feePayer: publicKey,
                recentBlockhash: blockhash,
            });

            // Check if the receiver's token account exists
            const receiverAccountInfo = await connection.getAccountInfo(receiverTokenAccount);

            if (!receiverAccountInfo) {
                // Add instruction to create the receiver's associated token account
                transaction.add(
                    createAssociatedTokenAccountInstruction(
                        publicKey,              // Payer of the transaction
                        receiverTokenAccount,   // Receiver's associated token account
                        receiverPublicKey,      // Receiver's public key
                        mintPublicKey           // Token mint
                    )
                );
            }

            // Add transfer instruction
            transaction.add(
                createTransferInstruction(
                    senderTokenAccount,       // Sender's associated token account
                    receiverTokenAccount,     // Receiver's associated token account
                    publicKey,                // Sender's public key
                    1000000000,               // Amount to transfer
                    [],
                    TOKEN_PROGRAM_ID
                )
            );

            // Send the transaction
            signature = await sendTransaction(transaction, connection);
            notify("info", "Transaction sent:", signature);

            // Confirm the transaction
            await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature }, "finalized");
            fireSuccessToaster('Transaction successful!');
            notify("success", "Transaction successful!", signature);
        } catch (error: any) {
            notify("error", `Transaction failed! ${error?.message}`, signature);
            fireErrorToaster('Transaction failed');
        } finally {
            setLoading(false);
        }
    }, [publicKey, connection, sendTransaction, receiverAddress, amount, notify]);


    const sendEth = async () => {
        try {
            // Check if Phantom wallet is available
            setETHLoading(true)
            if ((window as any).phantom?.ethereum) {
                const provider = new ethers.providers.Web3Provider((window as any).phantom.ethereum);
                const signer = provider.getSigner();

                // Convert amount to Wei
                const amountInWei = ethers.utils.parseEther(ETHAmount);

                // Send transaction
                const tx = await signer.sendTransaction({
                    to: receiverETHAddress,
                    value: amountInWei,
                });

                // setTransactionStatus(`Transaction sent! Hash: ${tx.hash}`);

                // Optionally wait for the transaction to be mined
                await tx.wait();
                // setTransactionStatus(`Transaction confirmed! Hash: ${tx.hash}`);
                fireSuccessToaster('Transaction confirmed!')
                await fetchEthBalance()
            } else {
                console.error('Phantom wallet is not available or not in Ethereum mode.');
                // setTransactionStatus('Phantom wallet is not available.');
            }
        } catch (error) {
            console.error('Transaction failed:', error);
            fireErrorToaster("Transaction Failed.")
            //   setTransactionStatus('Transaction failed. See console for details.');
        } finally {
            setETHLoading(false)
            setReceiverETHAddress('')
        }
    };

    // const onClick = useCallback(async () => {
    //     let signature: TransactionSignature | undefined = undefined;
    //     setLoading(true);

    //     try {
    //         if (!publicKey) throw new Error('Wallet not connected!');
    //         if (!receiverAddress) throw new Error('Receiver address is required!');

    //         // Define the token mint address (replace this with your token's mint address)
    //         const tokenMintAddress = new PublicKey('FiQgTEtYyJo4GqtBuT5EjBtw93f98HsfeAnsSr3EzjQw'); // Example token mint

    //         const receiverPublicKey = new PublicKey(receiverAddress);

    //         // Get the latest blockhash and context for the transaction
    //         const { context: { slot: minContextSlot }, value: { blockhash, lastValidBlockHeight } } = await connection.getLatestBlockhashAndContext();

    //         // Get sender's associated token account for the specified token
    //         const senderTokenAccount = await getOrCreateAssociatedTokenAccount(connection, publicKey, tokenMintAddress);

    //         // Get receiver's associated token account for the specified token
    //         const receiverTokenAccount = await getOrCreateAssociatedTokenAccount(connection, receiverPublicKey, tokenMintAddress);

    //         // Build the transfer instruction
    //         const transferInstruction = new Transaction().add(
    //             // Transfer token instruction (manually crafted)
    //             {
    //                 keys: [
    //                     { pubkey: senderTokenAccount, isSigner: false, isWritable: true },  // Sender's token account
    //                     { pubkey: receiverTokenAccount, isSigner: false, isWritable: true },  // Receiver's token account
    //                     { pubkey: publicKey, isSigner: true, isWritable: false },  // Sender's public key (signer)
    //                     { pubkey: tokenMintAddress, isSigner: false, isWritable: false },  // Token mint address
    //                 ],
    //                 programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),  // SPL Token Program ID
    //                 data: Buffer.from(Uint8Array.of(3, ...new Array(8).fill(amount * 1e9))), // TransferChecked instruction (3) with amount
    //             }
    //         );

    //         // Send the transaction
    //         signature = await sendTransaction(transferInstruction, connection, { minContextSlot });

    //         fireInfoToaster('Transaction sent');
    //         await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature });
    //         fireSuccessToaster('Transaction successful!');
    //         await fetchBalance();
    //         setReceiverAddress('');
    //     } catch (error: any) {
    //         fireErrorToaster(error.message);
    //         console.log(error.message);
    //     } finally {
    //         setLoading(false);
    //     }
    // }, [publicKey, connection, sendTransaction, notify, receiverAddress]);

    // Helper function to get or create an associated token account for a given wallet and token
    async function getOrCreateAssociatedTokenAccount(connection: Connection, ownerPublicKey: PublicKey, mintAddress: PublicKey) {
        const associatedTokenAddress = await getAssociatedTokenAddress(mintAddress, ownerPublicKey);

        // Check if the associated token account already exists
        const accountInfo = await connection.getAccountInfo(associatedTokenAddress);
        if (accountInfo === null) {
            // If not, create the associated token account
            const transaction = new Transaction().add(
                createAssociatedTokenAccountInstruction(ownerPublicKey, associatedTokenAddress, ownerPublicKey, mintAddress)
            );

            await sendTransaction(transaction, connection);
        }

        return associatedTokenAddress;  // Directly return the PublicKey
    }

    // Helper function to retrieve the associated token address (you can build it manually)
    async function getAssociatedTokenAddress(mint: PublicKey, owner: PublicKey) {
        const [address] = await PublicKey.findProgramAddress(
            [
                owner.toBuffer(),
                TOKEN_PROGRAM_ID.toBuffer(),
                mint.toBuffer(),
            ],
            ASSOCIATED_TOKEN_PROGRAM_ID
        );
        return address;
    }


    // function createAssociatedTokenAccountInstruction(owner: PublicKey, associatedTokenAddress: PublicKey, payer: PublicKey, mint: PublicKey) {
    //     return new TransactionInstruction({
    //         keys: [
    //             { pubkey: payer, isSigner: true, isWritable: true },  // Payer (the account creating the associated token account)
    //             { pubkey: associatedTokenAddress, isSigner: false, isWritable: true },  // Associated token account
    //             { pubkey: owner, isSigner: false, isWritable: false },  // Owner of the token account
    //             { pubkey: mint, isSigner: false, isWritable: false },  // Token mint
    //             { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    //             { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },  // Token Program
    //             { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },  // Associated Token Program
    //         ],
    //         programId: ASSOCIATED_TOKEN_PROGRAM_ID,
    //         data: Buffer.from([]),  // No extra data needed
    //     });
    // }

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

    const fetchBalance = async () => {
        if (publicKey) {
            const balanceLamports = await connection.getBalance(publicKey);
            console.log(balanceLamports);

            setBalance(balanceLamports / 1e9); // Convert lamports to SOL
        }
    };

    const handleCheckboxChange = () => {
        setIsChecked(!isChecked);
    }




    return (
        <>
            {/* <div className=''>
                <label className='me-3'>Sender Address:</label>
                <input
                    type="text"
                    value={senderAddress}
                    onChange={(e) => setSenderAddress(e.target.value)}
                    placeholder="Sender address"
                    className='border border-black rounded-lg p-3 my-3'
                />
            </div> */}
            <div className=''>
                <p className='font-medium text-lg pe-2'>Select Transfer Token: </p>
                <label className="themeSwitcherTwo shadow-card relative inline-flex cursor-pointer select-none items-center justify-center rounded-xl bg-[#512da8] p-1 border border-gray-200">
                    <input
                        type="checkbox"
                        className="sr-only"
                        checked={isChecked}
                        onChange={handleCheckboxChange}
                    />
                    <span
                        className={`flex items-center space-x-[6px] rounded-xl py-2 px-[18px] text-base font-medium text-white ${!isChecked ? ' bg-[#00B5EB]' : 'text-body-color'
                            }`}
                    >
                        ETH
                    </span>
                    <span
                        className={`flex items-center space-x-[6px] rounded-xl py-2 px-[18px] text-base font-medium text-white ${isChecked ? ' bg-[#00B5EB]' : 'text-body-color'
                            }`}
                    >
                        SOL
                    </span>
                </label>
            </div>
            {isChecked && <>
                <div>

                    <label className='me-3'>Receiver SOL Address:</label>
                    <input
                        type="text"
                        value={receiverAddress}
                        onChange={(e) => setReceiverAddress(e.target.value)}
                        placeholder="Receiver address"
                        className='border border-black rounded-lg p-3 my-3 w-96'
                    />
                </div>
                <div>

                    <Button variant="contained" color="secondary" onClick={onClick} disabled={!publicKey || loading || !receiverAddress}>
                        {loading ? <Loader size='20px' stroke='white' /> : 'Send Sol Transaction (devnet)'}
                    </Button>
                </div>
            </>}

            {!isChecked && <>
                <div>

                    <label className='me-3'>Receiver ETH Address:</label>
                    <input
                        type="text"
                        value={receiverETHAddress}
                        onChange={(e) => setReceiverETHAddress(e.target.value)}
                        placeholder="Receiver address"
                        className='border border-black rounded-lg p-3 my-3 w-96'
                    />
                </div>
                <div className=''>
                    <Button variant="contained" color="secondary" onClick={sendEth} disabled={!publicKey || ETHloading || !receiverETHAddress}>
                        {ETHloading ? <Loader size='20px' stroke='white' /> : 'Send ETH Transaction (devnet)'}
                    </Button>
                </div>
            </>}
            <div>
                <Detail />
            </div>
        </>
    );
};