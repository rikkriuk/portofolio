import { enCommon } from "./common";
import { enHome } from "./home";

export const en = {
  ...enCommon,
  ...enHome,
} as const;
