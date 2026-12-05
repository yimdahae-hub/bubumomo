import { infantDevelopment } from './infant-development';
import { preschoolDevelopment } from './preschool-development';
import { toddlerDevelopment } from './toddler-development';

type DevelopmentSource = { agency: string; title: string; range: string; url: string };
export type DevelopmentStage = {
  id: string;
  label: string;
  title: string;
  behavior: string[];
  communication: string[];
  emotions?: string[];
  activity: string[];
  examples: { title: string; text: string }[];
  source: DevelopmentSource;
  relatedSource?: DevelopmentSource;
};

export const developmentStages = {
  infant: infantDevelopment,
  toddler: toddlerDevelopment,
  preschool: preschoolDevelopment,
} satisfies Record<string, DevelopmentStage[]>;

export type DevelopmentAge = keyof typeof developmentStages;

export function hasDevelopmentGuide(age: string): age is DevelopmentAge {
  return Object.hasOwn(developmentStages, age);
}
