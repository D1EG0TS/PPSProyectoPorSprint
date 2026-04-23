import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const API_URL =
  process.env.API_URL || process.env.EXPROOF_API_URL || "http://localhost:3001";

function extractToken(request: NextRequest): string {
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  const cookieHeader = request.headers.get("Cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [key, ...val] = c.trim().split("=");
      return [key, val.join("=")];
    }),
  );

  if (cookies["accessToken"]) {
    return cookies["accessToken"];
  }

  if (cookies["auth-storage"]) {
    try {
      const authData = JSON.parse(decodeURIComponent(cookies["auth-storage"]));
      if (authData.state?.accessToken) {
        return authData.state.accessToken;
      }
    } catch {}
  }

  return "";
}

export async function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const isApiProxy = url.pathname.startsWith("/api");
  const targetPath = isApiProxy
    ? url.pathname.replace(/^\/api/, "") || "/"
    : url.pathname;
  const apiUrl = `${API_URL}${targetPath}${url.search}`;

  const token = extractToken(request);
  const cookieHeader = request.headers.get("Cookie") || "";

  const methodAllowsBody = !["GET", "HEAD"].includes(request.method);
  const originalContentType = request.headers.get("content-type") || undefined;
  let body: string | ArrayBuffer | undefined;
  let requestContentType: string | undefined;

  if (methodAllowsBody) {
    const shouldTreatAsJson =
      !!originalContentType &&
      originalContentType.toLowerCase().includes("application/json");

    if (shouldTreatAsJson) {
      const textBody = await request.text();
      body = textBody || undefined;
      requestContentType = body ? "application/json" : undefined;
    } else {
      const binaryBody = await request.arrayBuffer();
      body = binaryBody.byteLength > 0 ? binaryBody : undefined;
      requestContentType = body ? originalContentType : undefined;
    }
  }

  try {
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isSecureRequest =
      forwardedProto?.toLowerCase() === "https" || url.protocol === "https:";

    const apiResponse = await fetch(apiUrl, {
      method: request.method,
      headers: {
        ...(requestContentType ? { "Content-Type": requestContentType } : {}),
        Accept: isApiProxy ? "application/json" : "*/*",
        Authorization: token ? `Bearer ${token}` : "",
        Cookie: cookieHeader,
      },
      body,
    });

    if (!isApiProxy) {
      const passthrough = new NextResponse(apiResponse.body, {
        status: apiResponse.status,
      });

      apiResponse.headers.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie") return;
        passthrough.headers.set(key, value);
      });

      const setCookieHeaders = apiResponse.headers.getSetCookie();
      setCookieHeaders.forEach((cookie) => {
        passthrough.headers.append("Set-Cookie", cookie);
      });

      return passthrough;
    }

    const responseText = await apiResponse.text();

    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { raw: responseText };
    }

    const newResponse = NextResponse.json(responseData, {
      status: apiResponse.status,
    });

    const setCookieHeaders = apiResponse.headers.getSetCookie();

    setCookieHeaders.forEach((cookie) => {
      let fixedCookie = cookie.replace(/Domain=[^;]+;?/gi, "");

      if (!isSecureRequest) {
        fixedCookie = fixedCookie.replace(/;?\s*Secure/gi, "");
      }

      if (!fixedCookie.toLowerCase().includes("samesite=")) {
        fixedCookie = fixedCookie.replace(/(.*;)/, "$1 SameSite=Lax;");
      } else {
        fixedCookie = fixedCookie.replace(/SameSite=none/gi, "SameSite=Lax");
      }

      newResponse.headers.append("Set-Cookie", fixedCookie);
    });

    return newResponse;
  } catch (error) {
    console.error("[Middleware] Error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Proxy error" } },
      { status: 502 },
    );
  }
}

export const config = {
  matcher: ["/api/:path*", "/uploads/:path*"],
};
