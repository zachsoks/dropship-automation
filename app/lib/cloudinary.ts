// app/lib/cloudinary.ts
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function uploadImageFromUrl(url: string): Promise<string> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) throw new Error("Missing CLOUDINARY_CLOUD_NAME");
  if (!process.env.CLOUDINARY_API_KEY) throw new Error("Missing CLOUDINARY_API_KEY");
  if (!process.env.CLOUDINARY_API_SECRET) throw new Error("Missing CLOUDINARY_API_SECRET");

  // Cloudinary can pull remote images + follow redirects (fixes source.unsplash.com issues)
  const res = await cloudinary.uploader.upload(url, {
    folder: "dropshipauto/ads",
    resource_type: "image",
  });

  // Use secure CDN URL
  return res.secure_url;
}
