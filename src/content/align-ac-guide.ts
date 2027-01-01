import { guideSummaries } from "./guide-routes";
import type { PageDraft, RichNode } from "@/cms/pages/model";
import { alignAcPriceCopy, applyAcPriceRevision, applySofaPriceRevision } from "./ac-price-revision";
import { acDuctPricingNotice, miniCentralStartingPrice, wallAcMultipleQuote, wallAcStartingPrice } from "./local-ac-prices";

function alignGuideNodes(nodes: RichNode[]): RichNode[] {
  return nodes.map(node => ({
    ...node,
    items: node.items.map(row => {
      const text = row.map(item => item.text).join("");
      if (/מיני[־ –-]מרכזי|ניקוי מערכת מיני/.test(text) && /(?:500|550|600)\s*₪/.test(text))
        return [{...row[0],text:`ניקוי מיני מרכזי ${miniCentralStartingPrice} כולל מע״מ. המחיר כולל מאייד, אמבטיית ניקוז, פילטרים, חלקי מנוע נגישים ופתחים. ${acDuctPricingNotice}`}];
      if (/דוגמה לחישוב מחיר/.test(text)) {
        return [{ text: "איך נקבע המחיר בפועל?", bold: false, emphasis: false, link: null }];
      }
      // Published guide rows may split the price and service across bold spans.
      if (/מזגן עילי|מזגנים עיליים/.test(text) && !/מיני מרכזי|תעלות/.test(text) &&
          /(?<![\d,])(?:199|249|299|300|398|399)\s*₪/.test(text)) {
        return [{ ...row[0], text: wallAcMultipleQuote }];
      }
      if (text.includes("החישוב הוא")) return [{ ...row[0], text: "בודקים אילו תעלות נגישות ואילו דורשות ניקוי." }];
      if (text.includes("700 ₪") && text.includes("למערכת")) return [{ ...row[0], text: "מחיר ניקוי המערכת ותוספת התעלות מוצגים בנפרד." }];
      if (/התוספת היא לכל התעלות/.test(text)) {
        return [{ text: acDuctPricingNotice, bold: false, emphasis: false, link: null }];
      }
      if (/(?:תעל[וה]|700\s*₪)/.test(text) &&
          /(?:100|120|150|250|398|700)\s*₪/.test(text)) {
        return [{ text: acDuctPricingNotice, bold: false, emphasis: false, link: null }];
      }
      return row.map(item => ({
        ...item,
        text: /^(?:199|249)\s*₪(?: כולל מע״מ)?$/.test(item.text) ? wallAcStartingPrice :
          /^(?:500|550)\s*₪(?: כולל מע״מ)?$/.test(item.text) ? miniCentralStartingPrice :
            alignAcPriceCopy(item.text, "guide"),
      }));
    }),
  }));
}

export function alignAcGuide(slug: string, page: PageDraft): PageDraft {
  const summary = guideSummaries.find(guide => guide.slug === slug);
  if (slug === "sofa-cleaning-price" && summary) return { ...applySofaPriceRevision(page), seoDescription: summary.description };
  if (!summary || (slug !== "before-booking-ac-cleaning" && slug !== "ac-mini-central-and-ducts")) return page;
  const content = applyAcPriceRevision(page, "guide");
  return {
    ...content,
    seoDescription: summary.description,
    blocks: content.blocks.map((block, index) => block.type === "richText" ? ({
      ...block,
      payload: { ...block.payload, nodes: alignGuideNodes(page.blocks[index].payload.nodes as RichNode[]) },
    }) : block),
  };
}
