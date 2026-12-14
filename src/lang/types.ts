import type { en } from "./en";

export type Locale = "en" | "id";

export type DeepWidenStrings<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly DeepWidenStrings<U>[]
    : T extends object
      ? { readonly [K in keyof T]: DeepWidenStrings<T[K]> }
      : T;

export type TranslationDict = DeepWidenStrings<typeof en>;

type DotKeyPaths<T, Prefix extends string = ""> = T extends string
  ? Prefix
  : T extends readonly unknown[]
    ? never
    : T extends object
      ? {
          [K in keyof T & string]: DotKeyPaths<
            T[K],
            Prefix extends "" ? K : `${Prefix}.${K}`
          >;
        }[keyof T & string]
      : never;

export type LangKey = DotKeyPaths<TranslationDict>;
