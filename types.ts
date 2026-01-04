
export enum LiturgicalColor {
  PURPLE = 'purple',
  WHITE = 'white',
  GREEN = 'green',
  RED = 'red',
  BLACK = 'black',
  GOLD = 'gold'
}

export interface LiturgicalDay {
  date: Date;
  name: string;
  season: string;
  color: LiturgicalColor;
  description?: string;
}

export interface SearchParams {
  year: number;
  month: number;
  week: number;
}
