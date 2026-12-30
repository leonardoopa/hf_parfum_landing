import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const REACT = { regex: "^react(-dom)?(/|$)", message: "O modelo não conhece o React." };
const CONTROLE = { regex: "/controle/", message: "O modelo não conhece o controle." };
const VISAO = { regex: "/visao/", message: "Só a visão conhece a visão." };
const DADOS = {
  regex: "/modelo/(api|cliente|guardado|loja|rascunho|registro)$",
  message: "A visão pede os dados e as ações ao controle.",
  allowTypeImports: true,
};

/** O que cada camada não pode importar. Os testes ficam de fora. */
const camada = (pasta, ...proibidos) => ({
  files: [`src/**/${pasta}/**/*.{ts,tsx}`],
  ignores: ["**/*.test.*"],
  rules: { "@typescript-eslint/no-restricted-imports": ["error", { patterns: proibidos }] },
});

/** O site e o painel não se conhecem, e o que é dos dois não conhece nenhum. */
const separada = (pasta, outras) => ({
  files: [`src/${pasta}/**/*.{ts,tsx}`],
  rules: { "no-restricted-imports": ["error", { patterns: [{ regex: `/(${outras})/` }] }] },
});

export default tseslint.config(
  { ignores: ["dist"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended,
  camada("modelo", REACT, CONTROLE, VISAO),
  camada("controle", VISAO),
  camada("visao", DADOS),
  separada("site", "painel"),
  separada("painel", "site"),
  separada("{modelo,controle,visao}", "site|painel"),
);
