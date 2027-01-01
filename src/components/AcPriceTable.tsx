import { formatLocalAcPrice, localAcPrices, localAcPriceTerms } from "@/content/local-ac-prices";

export function AcPriceTable() {
  return <>
    <p className="leading-7">בניקוי עיליים המחיר נקבע לפי הכמות באותו ביקור. במיני מרכזי המחיר סופי למערכת, ללא ניקוי פנים התעלות. בשאר השירותים {localAcPriceTerms}</p>
    <table className="w-full border-collapse text-start text-sm sm:text-base">
      <caption className="sr-only">שירותים ומחירים כולל מע״מ</caption>
      <thead>
        <tr className="border-b">
          <th scope="col" className="py-2 pe-3 text-start">שירות</th>
          <th scope="col" className="py-2 text-start">מחיר כולל מע״מ</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(localAcPrices).map(([key, { service, amount }]) => (
          <tr key={service} className="border-b">
            <th scope="row" className="py-2 pe-3 text-start font-medium">{service}</th>
            <td className="py-2">{key === "basic" || key === "deep" ? (
              <span>{amount} ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור, כולל מע״מ. חבילות מוזלות ל־4–8 מזגנים.</span>
            ) : key==="miniCentral" ? amount+" ₪ למערכת" : formatLocalAcPrice(amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>;
}
