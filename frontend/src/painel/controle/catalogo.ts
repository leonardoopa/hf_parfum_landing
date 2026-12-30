import { api } from "../modelo/api";
import { useCarregamento } from "./carregamento";

/** Os perfumes, com os ocultos, e os preços de varejo e de atacado. */
export const useCatalogoDoPainel = () => useCarregamento("perfumes", api.perfumes);
