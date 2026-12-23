import {
  createContext,
  useContext,
  type Dispatch,
  type SetStateAction,
} from 'react';

interface ISearchContext {
  inputValue: string;
  setInputValue: Dispatch<SetStateAction<string>>;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  highlightedIndex: number;
  setHighlightedIndex: Dispatch<SetStateAction<number>>;
  /** The home page's search has scrolled away, so the header's takes over. */
  isDocked: boolean;
  setIsDocked: Dispatch<SetStateAction<boolean>>;
}

// State shared by the header and home page search fields.
export const SearchContext = createContext<ISearchContext | null>(null);

export function useSearch(): ISearchContext {
  const search = useContext(SearchContext);
  if (!search) {
    throw new Error('useSearch must be used within SearchContext');
  }
  return search;
}
