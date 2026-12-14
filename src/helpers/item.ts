export const isLastItemOfNavItems = (index: number, items: unknown[]) => {
   return index === items.length - 1;
}

export const randromNumber = (min: number, max: number) => {
   return Math.floor(Math.random() * (max - min + 1)) + min;
}