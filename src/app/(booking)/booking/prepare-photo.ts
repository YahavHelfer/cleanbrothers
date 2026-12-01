// Resize on the phone so a camera original fits the booking request.
export async function preparePhoto(file: File): Promise<File> {
  if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 20_000_000)
    throw Error("אפשר לצרף תמונת JPG, PNG או WebP עד 20MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", .74));
    if (!blob || blob.size > 850000) throw Error();
    return new File([blob], file.name, {type:"image/jpeg"});
  } finally { URL.revokeObjectURL(url); }
}
