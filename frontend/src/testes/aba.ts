import { act } from "@testing-library/react";

/** O dono sai da aba e volta. */
export const voltarParaAba = () =>
  act(async () => void document.dispatchEvent(new Event("visibilitychange")));
