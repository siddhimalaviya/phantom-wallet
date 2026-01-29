import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { SystemProgram, Transaction } from '@solana/web3.js';
import { base58 } from 'ethers/lib/utils';
import React from 'react'
import {
    clusterApiUrl,
    Connection,
    Keypair,
    PublicKey,
} from "@solana/web3.js";
import { Button } from '@mui/material';
import { ASSOCIATED_TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction, createTransferInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { fireErrorToaster, fireSuccessToaster } from '../utils/commonFunction';
import Loader from './Loader';
import Detail from './Detail';
const SendMultiTransaction = () => {
    const [receiverAddresses, setReceiverAddresses] = React.useState<string[]>([""]);
    const [loading, setLoading] = React.useState<boolean>(false);

    const { publicKey, sendTransaction } = useWallet();
    const { connection } = useConnection();

    const handleReceiverAddressChange = (index: number, value: string) => {
        setReceiverAddresses((prev) => {
            const updated = [...prev];
            updated[index] = value; // Update the specific index
            return updated;
        });
    };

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

    const transferCustomToken = async (mintAddress: string) => {
        setLoading(true)
        const mintPublicKey = new PublicKey(mintAddress);

        // Custom token mint address (replace with your token's mint address)
        if (!publicKey) throw new Error("Wallet not connected!");

        const senderTokenAccount = await getAssociatedTokenAddress(mintPublicKey, publicKey);
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');

        const transaction = new Transaction({
            feePayer: publicKey,
            recentBlockhash: blockhash,
        });

        // Loop through the receiver addresses and add transfer instructions
        for (const receiverAddress of receiverAddresses) {
            const receiverPublicKey = new PublicKey(receiverAddress);
            const receiverTokenAccount = await getAssociatedTokenAddress(mintPublicKey, receiverPublicKey);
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

            // Add transfer instruction for each receiver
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
        }
        // Send transaction
        try {
            const signature = await sendTransaction(transaction, connection);
            await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature }, 'finalized');
            fireSuccessToaster("Transation Success")
            setReceiverAddresses([""])
            console.log('Transaction successful', signature);
        } catch (error) {
            console.error('Transaction failed', error);
            fireErrorToaster("Transation Failed")

        } finally {
            setLoading(false)
        }
    };

    console.log(receiverAddresses);

    const addReceiverInput = () => {
        setReceiverAddresses((prev) => [...prev, ""]); // Add a new empty string to the array
    };

    const removeReceiverInput = (index: number) => {
        setReceiverAddresses((prev) => prev.filter((_, i) => i !== index)); // Remove the address at the specific index
    };

    return (
        <div>
            {/* <div>
                <label className='me-3'>Receiver Address 1:</label>
                <input
                    type="text"
                    value={receiverAddresses[0]}
                    onChange={(e) => handleReceiverAddressChange(0, e.target.value)}
                    placeholder="Receiver address"
                    className='border border-black rounded-lg p-3 my-3 w-96'
                />
            </div>
            <div>


                <label className='me-3'>Receiver Address 2:</label>
                <input
                    type="text"
                    value={receiverAddresses[1]}
                    onChange={(e) => handleReceiverAddressChange(1, e.target.value)}
                    placeholder="Receiver address"
                    className='border border-black rounded-lg p-3 my-3 w-96'
                />
            </div> */}
            {receiverAddresses.map((address, index) => (
                <div key={index} className="mb-3">
                    <label className="me-3">Receiver Address {index + 1}:</label>
                    <input
                        type="text"
                        value={address}
                        onChange={(e) => handleReceiverAddressChange(index, e.target.value)}
                        placeholder="Receiver address"
                        className="border border-black rounded-lg p-3 w-96"
                    />
                    {receiverAddresses.length > 1 && <Button
                        variant="outlined"
                        color="error"
                        onClick={() => removeReceiverInput(index)}
                        style={{ marginLeft: "10px" }}
                    >
                        Remove
                    </Button>}
                </div>
            ))}
            <div>

                <Button variant="contained" color="primary" onClick={addReceiverInput} style={{ marginBottom: "20px" }}>
                    Add Receiver Address
                </Button>
            </div>
            <Button variant="contained" color="secondary" onClick={() => transferCustomToken("Gj666kWkAWdz3uBKuXAPXZmpNdyPG9bcHSyvHigUvUjF")} disabled={receiverAddresses.length === 0 || loading}>
                {loading ? <Loader size='20px' stroke='white' /> : 'Send Sol Transaction (devnet)'}
            </Button>
            <Detail />
        </div>
    )
}

export default SendMultiTransaction