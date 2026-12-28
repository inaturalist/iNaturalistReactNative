// eslint-disable-next-line no-restricted-imports -- this is the wrapper
import { useTranslation } from "react-i18next";

// return unmodified `useTranslation` for all platforms except android which needs a shim
export default useTranslation;
