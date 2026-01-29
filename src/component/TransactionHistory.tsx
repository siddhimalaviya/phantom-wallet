import React, { useEffect, useState } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';

const SOLANA_RPC_ENDPOINT = 'https://api.devnet.solana.com'; // Or use Mainnet/Testnet
const connection = new Connection(SOLANA_RPC_ENDPOINT);

interface TransactionHistoryProps {
    publicKey: PublicKey;
}

const TransactionHistory: React.FC<TransactionHistoryProps> = ({ publicKey }) => {
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchTransactionHistory = async () => {
            try {
                setLoading(true);

                // Get transaction signatures (the first 10 most recent transactions)
                const confirmedSignatures = await connection.getSignaturesForAddress(publicKey, { limit: 10 });

                // Fetch full transaction details for each signature
                const fetchedTransactions = await Promise.all(
                    confirmedSignatures.map(async (signatureInfo) => {
                        const transaction = await connection.getParsedTransaction(signatureInfo.signature);
                        return transaction;
                    })
                );

                setTransactions(fetchedTransactions);
                console.log(fetchedTransactions);

            } catch (error) {
                console.error('Error fetching transaction history:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchTransactionHistory();
    }, [publicKey]);

    if (loading) {
        return <p>Loading transaction history...</p>;
    }


    return (
        <div>
            <h3 className='text-xl font-medium'>Transaction History</h3>
            {transactions.length === 0 ? (
                <p>No transactions found</p>
            ) : (
                <ul>
                    <div className='grid grid-cols-3 gap-6'>
                        {transactions.map((tx, index) => {
                            // Parse the 'from' and 'to' addresses from transaction
                            const instructions = tx?.transaction?.message?.instructions ?? [];
                            const fromAddress = instructions[0]?.parsed?.info?.destination ?? 'Unknown';
                            const toAddress = instructions[0]?.parsed?.info?.source ?? 'Unknown';
                            const amount = Number(instructions[0]?.parsed?.info?.lamports) / 1e9;

                            console.log(instructions[0]);

                            return (
                                <div className='border border-gray-400 rounded-xl shadow-lg shadow-gray-400' key={index}>
                                    {/* <p>Signature: {tx?.transaction?.signatures[0]}</p> */}
                                    {fromAddress !== "Unknown" ? <p>From: {fromAddress}</p> : ''}
                                    {toAddress !== "Unknown" ? <p>To: {toAddress}</p> : ''}
                                    <p>Block Time: {tx?.blockTime ? new Date(tx.blockTime * 1000).toLocaleString() : 'N/A'}</p>
                                    <p>Slot: {tx?.slot}</p>
                                    <p>Amount: {amount ? amount : 0} SOL</p>
                                </div>
                            );
                        })}
                    </div>
                </ul>
            )}
        </div>
    );
};

export default TransactionHistory;
