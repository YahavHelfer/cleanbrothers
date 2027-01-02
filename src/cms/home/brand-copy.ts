import type { HomeDraft } from "./model";

export const homeHeading = "חברת ניקיון לבית, לעסק ולרכב.";
export const homeSeoTitle = "חברת ניקיון לבית, לעסק ולרכב | Clean Brothers";
export const homeSeoDescription =
  "ניקיון דירות לפני אכלוס ואחרי שיפוץ, ניקוי ספות, מזרנים, שטיחים, ריפודי רכב, מזגנים וחלונות. צוות Clean Brothers מגיע אליכם במרכז ובשרון.";

// Only migrate the previous defaults on read. Keep custom CMS copy and stored revisions intact.
export function alignHomeBrandCopy(page: HomeDraft): HomeDraft {
  const oldHeading = "ניקיון מקצועי לבית, לעסק ולרכב";
  const oldDescription = "ניקוי ספות, מזרנים, שטיחים, ריפודי רכב, מזגנים וחלונות לבית ולעסק. שירות מקצועי עד הלקוח באזור המרכז מבית CleanBrothers.";
  const updateHeading = page.h1.trim() === oldHeading;
  return {
    ...page,
    h1: updateHeading ? homeHeading : page.h1,
    blocks: updateHeading ? page.blocks.map(block => block.type === "homeHero"
      ? { ...block, payload: { ...block.payload, title: homeHeading } } : block) : page.blocks,
    seoTitle: page.seoTitle.trim().replace("Clean Brothers", "CleanBrothers") === "CleanBrothers | " + oldHeading
      ? homeSeoTitle : page.seoTitle,
    seoDescription: page.seoDescription.trim().replace("Clean Brothers", "CleanBrothers") === oldDescription
      ? homeSeoDescription : page.seoDescription,
  };
}
