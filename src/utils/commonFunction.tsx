import { ASSOCIATED_TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction, getAssociatedTokenAddress, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { PublicKey, Transaction } from "@solana/web3.js";
import { Bounce, toast } from "react-toastify";
import { mintAddresses } from "../constant/data";


export const fireSuccessToaster = (msg: any) => {
    toast.success(msg, {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
        transition: Bounce,
    });
}
export const fireErrorToaster = (msg: any) => {
    toast.error(msg, {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
        transition: Bounce,
    });
}
export const fireInfoToaster = (msg: any) => {
    toast.info(msg, {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
        transition: Bounce,
    });
}

export async function addTokenToPhantom(connection: any, publicKey: any, sendTransaction: any) {
    const mintAddress = 'Es9vMFrzrJ6N8wD2deQ2u7dXPV7E8SBkDrdPEQxufuvH'
    console.log(publicKey);

    try {
        const mintPublicKey = new PublicKey(mintAddress);

        // Get associated token address (this is where the token will live in the user's wallet)
        const associatedTokenAddress = await getAssociatedTokenAddress(
            mintPublicKey,
            publicKey,
            false,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
        );

        // Check if token account already exists
        const tokenAccountInfo = await connection.getAccountInfo(associatedTokenAddress);
        if (tokenAccountInfo === null) {
            // Token account doesn't exist, create it
            const transaction = new Transaction().add(
                createAssociatedTokenAccountInstruction(
                    publicKey,
                    associatedTokenAddress,
                    publicKey,
                    mintPublicKey,
                    TOKEN_PROGRAM_ID,
                    ASSOCIATED_TOKEN_PROGRAM_ID
                )
            );

            // Send the transaction
            const signature = await sendTransaction(transaction, connection);
            await connection.confirmTransaction(signature, 'processed');
            console.log('Token account created:', associatedTokenAddress.toBase58());
        } else {
            console.log('Token account already exists:', associatedTokenAddress.toBase58());
        }
    } catch (error) {
        console.error('Error adding token to Phantom:', error);
    }
}

export const fetchTokenBalances = async (publicKey: any) => {

    const rpcUrl = "https://api.devnet.solana.com"; // Replace with the desired RPC endpoint


    const balances: { name: string; balance: number }[] = [];// Array to store balances with names

    for (const token of mintAddresses) {
        if (token.mint) {
            try {
                // Step 1: Fetch all token accounts for the wallet
                const response = await fetch(rpcUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        jsonrpc: "2.0",
                        id: 1,
                        method: "getTokenAccountsByOwner",
                        params: [
                            publicKey, // Wallet address as a base58 string
                            { mint: token.mint }, // Filter by token mint
                            { encoding: "jsonParsed" }, // Response format
                        ],
                    }),
                });

                const data = await response.json();

                // Step 2: Extract the token account balance
                if (data?.result?.value?.length > 0) {
                    const tokenAccount = data.result.value[0];
                    const balanceResponse = await fetch(rpcUrl, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            jsonrpc: "2.0",
                            id: 1,
                            method: "getTokenAccountBalance",
                            params: [tokenAccount.pubkey],
                        }),
                    });

                    const balanceData = await balanceResponse.json();
                    const balance = balanceData?.result?.value?.uiAmount || 0;

                    // Push the token name and balance into the balances array
                    balances.push({ name: token.name, balance });
                } else {
                    // If no balance is found, push 0
                    balances.push({ name: token.name, balance: 0 });
                }
            } catch (error) {
                console.error(`Failed to fetch balance for ${token.name}:`, error);
                balances.push({ name: token.name, balance: 0 }); // Handle errors by pushing 0 balance
            }

        }
    }

    // Update state with balances

    return balances; // Ensure you have a state like `const [otherBalances, setOtherBalances] = useState([]);`
};

