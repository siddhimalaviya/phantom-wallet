import { createContext, FC, ReactNode, useContext, useState } from "react";
interface BalanceContextType {
    balance: number | null;
    setBalance: React.Dispatch<React.SetStateAction<number | null>>;
    ETHBalance: number | null;
    setETHBalance: React.Dispatch<React.SetStateAction<number | null>>;
    otherBalance: { name: string; balance: number }[] | null;
    setOtherBalance: React.Dispatch<React.SetStateAction<{ name: string; balance: number }[] | null>>;
}

// Create the context with an initial value of undefined
const BalanceContext = createContext<BalanceContextType | undefined>(undefined);

export const useBalance = () => {
    const context = useContext(BalanceContext);
    if (!context) {
        throw new Error('useBalance must be used within a BalanceProvider');
    }
    return context;
};

export const BalanceProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const [balance, setBalance] = useState<number | null>(null);
    const [ETHBalance, setETHBalance] = useState<number | null>(null);
    const [otherBalance, setOtherBalance] = useState<{ name: string; balance: number }[] | null>(null);

    return (
        <BalanceContext.Provider value={{ balance, ETHBalance, setBalance, setETHBalance, otherBalance, setOtherBalance }}>
            {children}
        </BalanceContext.Provider>
    );
};