export async function prepareImage(file: File) {
  if (
    file.size > 12_000_000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new Error("اختر JPEG أو PNG أو WebP بحجم أقصى 12 ميجابايت.");
  const image = await createImageBitmap(file);
  try {
    if (
      image.width * image.height > 24_000_000 ||
      Math.min(image.width, image.height) < 30
    )
      throw new Error("أبعاد الصورة غير مناسبة. الحد الأقصى 24 مليون بكسل.");
    const form = new FormData();
    for (const [name, max] of [
      ["card", 480],
      ["profile", 1280],
      ["zoom", 2000],
    ] as const) {
      const ratio = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * ratio);
      canvas.height = Math.round(image.height * ratio);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تعذرت معالجة الصورة");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", name === "card" ? 0.77 : 0.83),
      );
      if (!blob || blob.size > 1_500_000)
        throw new Error("الصورة الناتجة كبيرة جدًا. اختر صورة أصغر.");
      form.set(name, blob, `${name}.jpg`);
    }
    return form;
  } finally {
    image.close();
  }
}
