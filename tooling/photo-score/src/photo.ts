import type { Photo } from "@workspace/photo"
import sharp from "sharp"

import { fittedSize } from "./photo-size"

const quality = 85

export async function loadPhoto(file: string): Promise<Photo> {
  const upright = await sharp(file).rotate().toBuffer()
  const size = fittedSize(await sharp(upright).metadata())
  const jpeg = await sharp(upright)
    .resize(size.width, size.height, { fit: "fill" })
    .jpeg({ quality })
    .toBuffer()
  return { ...size, data: jpeg.toString("base64") }
}
