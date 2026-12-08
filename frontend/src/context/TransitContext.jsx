import { createContext, useContext } from 'react';

export const TransitContext = createContext(null);
export const useTransit = () => useContext(TransitContext);
