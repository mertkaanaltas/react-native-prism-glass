export const GLASS_SKSL: string = `
uniform shader uBackdrop;
uniform float2 uOrigin;
uniform float4 uGeometry; // width, height, corner radius, elastic deformation
uniform float uInset;
uniform float3 uTouch;    // x, y, pressure
uniform float4 uOptics;   // refractive index, thickness, air gap, bevel width
uniform float3 uDetail;   // blur radius, dispersion, quality tier
layout(color) uniform half4 uTint;
layout(color) uniform half4 uBase;

float3 transmittedRay(float3 incident, float3 normal, float eta) {
  float cosine = -dot(incident, normal);
  float k = 1.0 - eta * eta * (1.0 - cosine * cosine);
  if (k <= 0.0) return float3(0.0); // Total internal reflection.
  return eta * incident + (eta * cosine - sqrt(k)) * normal;
}

float3 traceLens(float3 normal, float ior) {
  float3 ray = transmittedRay(float3(0.0, 0.0, -1.0), normal, 1.0 / ior);
  float3 exitRay = transmittedRay(ray, float3(0.0, 0.0, 1.0), ior);
  float2 throughGlass = ray.xy / max(0.25, -ray.z) * uOptics.y;
  float2 throughAir = exitRay.xy / max(0.28, -exitRay.z) * uOptics.z;
  return float3(clamp(throughGlass + throughAir, float2(-64.0), float2(64.0)),
    exitRay.z == 0.0 ? 1.0 : 0.0);
}

float3 backdrop(float2 p) {
  half4 pixel = uBackdrop.eval(p);
  return float3(pixel.rgb) + (1.0 - float(pixel.a)) * float3(uBase.rgb);
}

half4 main(float2 p) {
  float2 size = uGeometry.xy;
  float2 center = size * 0.5;
  float2 local = p - center;
  float2 fromTouch = p - uTouch.xy;
  float touchSize = max(22.0, min(size.x, size.y) * 0.54);
  float touchFalloff = exp(-dot(fromTouch, fromTouch) / (touchSize * touchSize));
  float strain = clamp(uGeometry.w, -1.3, 1.3);
  float2 warped = local * float2(1.0 - 0.018 * strain, 1.0 + 0.05 * strain);
  warped += fromTouch * (uTouch.z * 0.055 * touchFalloff);
  float2 extents = max(float2(0.25), center - float2(1.35 + max(uInset, 0.0), 1.35));
  float radius = clamp(uGeometry.z, 0.0, min(extents.x, extents.y));
  float2 q = abs(warped) - (extents - radius);
  float2 outer = max(q, float2(0.0));
  float outsideLength = length(outer);
  float sdf = outsideLength + min(max(q.x, q.y), 0.0) - radius;
  float coverage = 1.0 - smoothstep(-0.6, 0.6, sdf);
  if (coverage <= 0.0) return half4(0.0);

  float2 axis = q.x > q.y ? float2(1.0, 0.0) : float2(0.0, 1.0);
  float2 outward = float2(warped.x < 0.0 ? -1.0 : 1.0, warped.y < 0.0 ? -1.0 : 1.0);
  float2 direction = mix(axis, outer / max(outsideLength, 0.0001),
    smoothstep(0.01, 0.85, outsideLength)) * outward;
  float bevel = min(uOptics.w, min(extents.x, extents.y));
  float edge = pow(clamp(1.0 + sdf / max(1.0, bevel), 0.0, 1.0), 1.65);
  // Smooth height-field gradient from the rounded rim, an elastic bow, and the touch dent.
  float2 slope = direction * edge * 1.55;
  slope += (warped / max(center, float2(1.0))) * strain * 0.17;
  slope -= fromTouch * (touchFalloff * uTouch.z * 0.25 / touchSize);
  float3 n = normalize(float3(slope, 1.0));
  float2 scene = p + uOrigin;
  float index = uOptics.x;
  float3 trace = traceLens(n, index);
  float2 uv = scene + trace.xy;
  float3 color = backdrop(uv);

  if (uDetail.z > 1.5) {
    float dispersion = min(uDetail.y, index - 1.0) * (0.4 + edge);
    if (dispersion > 0.001) {
      color.r = backdrop(scene + traceLens(n, max(1.0, index - dispersion)).xy).r;
      color.b = backdrop(scene + traceLens(n, index + dispersion).xy).b;
    }
    if (uDetail.x > 0.05) {
      float2 dx = float2(uDetail.x, 0.0);
      float2 dy = dx.yx;
      color = color * 0.52 + 0.12 * (backdrop(uv + dx) + backdrop(uv - dx)
        + backdrop(uv + dy) + backdrop(uv - dy));
    }
  } else if (uDetail.z > 0.5 && uDetail.x > 0.05) {
    float2 diagonal = float2(0.62, 0.62) * uDetail.x;
    color = color * 0.58 + 0.21 * (backdrop(uv + diagonal) + backdrop(uv - diagonal));
  }

  float r0 = (index - 1.0) / (index + 1.0);
  float fresnel = r0 * r0 + (1.0 - r0 * r0) * pow(1.0 - n.z, 5.0);
  float light = clamp(dot(n.xy, normalize(float2(-0.45, -0.89))), -1.0, 1.0);
  float line = (1.0 - smoothstep(0.10, 1.8, abs(sdf + 0.46)));
  color = mix(color, float3(uBase.rgb), trace.z * 0.64);
  color = mix(color, float3(uTint.rgb), float(uTint.a));
  color *= 1.0 - edge * max(-light, 0.0) * 0.24;
  color = mix(color, float3(0.88, 0.95, 1.0),
    clamp(max(fresnel, trace.z) * 0.47 + edge * max(light, 0.0) * 0.29 + line * (0.19 + light * 0.12), 0.0, 0.8));
  return half4(half3(color * coverage), half(coverage));
}
`;
