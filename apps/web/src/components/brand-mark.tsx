import lockupDark from "@workspace/brand/svg/lockup-dark.svg?url"
import lockup from "@workspace/brand/svg/lockup.svg?url"
import logomarkDark from "@workspace/brand/svg/logomark-dark.svg?url"
import logomark from "@workspace/brand/svg/logomark.svg?url"

const ASSETS = {
  lockup: { light: lockup, dark: lockupDark },
  logomark: { light: logomark, dark: logomarkDark },
}

export function BrandMark({
  variant,
  alt,
  className = "",
}: {
  variant: keyof typeof ASSETS
  alt: string
  className?: string
}) {
  const asset = ASSETS[variant]
  return (
    <picture>
      <source srcSet={asset.dark} media="(prefers-color-scheme: dark)" />
      <img src={asset.light} alt={alt} className={className} />
    </picture>
  )
}
