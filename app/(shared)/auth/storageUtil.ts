import Cookies from "js-cookie";

const ACCESS_TOKEN = "accessToken";
const REFRESH_TOKEN = "refreshToken";
const SHOP_NAME = "shopName";
const STATUS = "status";
const THEME_ID = "themeId";
const ACCESS_TOKEN_EXPIRES_IN = "accessTokenExpiresIn";

interface LoginInfo {
  accessToken: string;
  shopName: string;
  accessTokenExpiresIn: string;
  refreshToken: string;
}

// LocalStorage 공통 함수
export const setLocalStorage = (key: string, value: string | number) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, String(value));
  } catch (e) {
    console.error(`Failed to set localStorage: ${key}`, e);
  }
};

export const getLocalStorage = (
  key: string,
  defaultValue: string | null = null
): string | null => {
  if (typeof window === "undefined") return defaultValue;

  try {
    return window.localStorage.getItem(key) ?? defaultValue;
  } catch (e) {
    console.error(`Failed to get localStorage: ${key}`, e);
    return defaultValue;
  }
};

export const removeLocalStorageItem = (key: string) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(key);
  } catch (e) {
    console.error(`Failed to remove localStorage: ${key}`, e);
  }
};

// 로그인 정보
export const setLoginInfo = (loginInfo: LoginInfo) => {
  const { accessToken, refreshToken, shopName, accessTokenExpiresIn } =
    loginInfo;

  setLocalStorage(ACCESS_TOKEN, accessToken);

  Cookies.set(REFRESH_TOKEN, refreshToken, {
    secure: true,
    sameSite: "Strict",
    expires: 7,
  });

  setLocalStorage(SHOP_NAME, shopName);
  setLocalStorage(ACCESS_TOKEN_EXPIRES_IN, accessTokenExpiresIn);
};

export const getLoginInfo = (): LoginInfo => {
  return {
    accessToken: getLocalStorage(ACCESS_TOKEN) || "",
    refreshToken: Cookies.get(REFRESH_TOKEN) || "",
    shopName: getLocalStorage(SHOP_NAME) || "",
    accessTokenExpiresIn: getLocalStorage(ACCESS_TOKEN_EXPIRES_IN) || "",
  };
};

// 상태 관리
export const setStatus = (status: string) => {
  setLocalStorage(STATUS, status);
};

export const getStatus = () => getLocalStorage(STATUS);

// 선택된 테마 관리
export const setSelectedThemeId = (themeId: number) => {
  setLocalStorage(THEME_ID, themeId);
};

export const getSelectedThemeId = (): string | null => {
  return getLocalStorage(THEME_ID);
};

export const removeThemeId = () => {
  removeLocalStorageItem(THEME_ID);
};

// 인증 정보 제거
export const removeAccessToken = () => {
  removeLocalStorageItem(ACCESS_TOKEN);
  Cookies.remove(REFRESH_TOKEN);
};

export const removeLocalStorageAll = () => {
  if (typeof window === "undefined") return;

  setLocalStorage(ACCESS_TOKEN, "");
  setLocalStorage(SHOP_NAME, "");
  setLocalStorage(ACCESS_TOKEN_EXPIRES_IN, "");

  Cookies.remove(REFRESH_TOKEN);
};
