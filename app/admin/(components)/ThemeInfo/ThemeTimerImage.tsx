import Image from "next/image";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import Lottie from "react-lottie-player";

import useModal from "@/(shared)/hooks/useModal";
import { useTimerImageWrite } from "@/(shared)/atoms/timerImage.atom";
import { useToastWrite } from "@/(shared)/atoms/toast.atom";
import { useSelectedTheme } from "@/(shared)/atoms/selectedTheme.atom";
import { defaultTimerImage, QuestionIconProps } from "@/admin/(consts)/sidebar";
import Tooltip from "@/admin/(components)/Tooltip/Container";
import DeleteDialog from "@/(shared)/components/Dialog/TimerImageDelete/Dialog";
import PreviewDialog from "@/(shared)/components/Dialog/Preview/Dialog";
import Dialog from "@/(shared)/components/Dialog/Image/Dialog";

import loaderJson from "../../../../public/lottie/loader.json";
import { getCompressImage } from "../ThemeDrawer/helpers/imageHelpers";

export default function ThemeTimerImage() {
  const [selectedTheme, setSelectedTheme] = useSelectedTheme();
  const setTimerImage = useTimerImageWrite();
  const setToast = useToastWrite();

  const [isTimerImageLoading, setIsTimerImageLoading] = useState(false);
  const [timerImageUrl, setTimerImageUrl] = useState<string>(defaultTimerImage);
  useEffect(() => {
    if (selectedTheme.themeImageUrl) {
      setTimerImageUrl(selectedTheme.themeImageUrl);
      setSelectedTheme((prev) => ({
        ...prev,
        useTimerUrl: true,
        themeImageUrl: selectedTheme.themeImageUrl,
      }));
      return;
    }
    setTimerImageUrl(defaultTimerImage);
  }, [selectedTheme.themeImageUrl]);

  const TimerImageProps = {
    src: timerImageUrl || "",
    alt: "NEXT ROOM",
    width: 120,
    height: 120,
  };

  const { open } = useModal();

  const addImageInputRef = useRef<HTMLInputElement>(null);
  const fileReset = () => {
    if (addImageInputRef.current) {
      addImageInputRef.current.value = "";
    }
  };

  const handleFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    if (file.size > 500 * 1024) {
      setIsTimerImageLoading(true);
      const options = {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1000,
        useWebWorker: true,
      };
      try {
        const compressedFile = await getCompressImage(file, options);
        setTimerImage({ timerImage: compressedFile });
      } catch (error) {
        console.error(error);
        setToast({
          isOpen: true,
          title: "이미지를 처리하지 못했습니다.",
          text: "다른 이미지를 선택해 주세요.",
        });
        return;
      } finally {
        fileReset();
        setIsTimerImageLoading(false);
      }
    } else {
      setTimerImage({ timerImage: file });
    }

    open(Dialog);
    fileReset();
  };
  const handleAddTimerImageBtnClick = () => {
    addImageInputRef.current?.click();
  };
  const handlePreviewBtnClick = () => {
    open(PreviewDialog);
  };

  const handleDelTimerImageBtnClick = () => {
    open(DeleteDialog);
  };
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className="theme_image__container">
      <div className="theme-image-title">
        <span>타이머 배경</span>
        <Image
          {...QuestionIconProps}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="tooptip-button"
        />
        {isHovered && <Tooltip />}
      </div>
      <div className="theme-images">
        <div className="theme-image-box">
          <div className="theme-image-loader-box">
            {isTimerImageLoading && (
              <Lottie
                loop
                animationData={loaderJson}
                play
                style={{ width: 120, height: 120 }}
              />
            )}
          </div>
          <Image {...TimerImageProps} />
          {selectedTheme.useTimerUrl && (
            <div
              className="theme-image-dimmed"
              onClick={handleDelTimerImageBtnClick}
            >
              <button className="button28" type="button">
                삭제
              </button>
            </div>
          )}
        </div>
        <input
          type="file"
          onChange={handleFileInputChange}
          accept="image/*"
          style={{ display: "none" }}
          ref={addImageInputRef}
        />
        {selectedTheme.useTimerUrl ? (
          <button
            className="secondary_button40"
            onClick={handlePreviewBtnClick}
          >
            미리보기
          </button>
        ) : (
          <button className="button40" onClick={handleAddTimerImageBtnClick}>
            배경 등록하기
          </button>
        )}
      </div>
    </div>
  );
}
