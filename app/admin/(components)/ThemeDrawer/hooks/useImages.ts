import {
  ChangeEvent,
  Dispatch,
  MouseEvent,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";

import { useCreateHint } from "@/(shared)/atoms/createHint.atom";
import { useSelectedHint } from "@/(shared)/atoms/selectedHint.atom";
import { useToastWrite } from "@/(shared)/atoms/toast.atom";
import { getStatus } from "@/(shared)/auth/storageUtil";
import { subscribeLinkURL } from "@/admin/(consts)/sidebar";

import { getCompressImage } from "../helpers/imageHelpers";

const useImages = ({
  imageType,
  images,
  setImages,
}: {
  imageType: string;
  images: File[];
  setImages: Dispatch<SetStateAction<File[]>>;
}) => {
  const status = getStatus();

  const [selectedHint, setSelectedHint] = useSelectedHint();
  const [, setCreateHint] = useCreateHint();
  const setToast = useToastWrite();

  const [imgCnt, setImgCnt] = useState<number>(3);
  const hintRef = useRef<string>("");
  const answerRef = useRef<string>("");

  const hintInputRef = useRef<HTMLInputElement>(null);
  const answerInputRef = useRef<HTMLInputElement>(null);

  // 가지고 있던 이미지 갯수를 빼줘서 남은 imgCnt 계산
  useEffect(() => {
    const selectedImages =
      imageType === "hint"
        ? selectedHint.hintImageUrlList
        : selectedHint.answerImageUrlList;

    setImgCnt(3 - images.length - (selectedImages?.length ?? 0));
  }, [imageType, images, selectedHint]);

  // 이미지 파일 핸들러
  const handleFileInputClick = (e: MouseEvent<HTMLInputElement>) => {
    if (imgCnt === 0) {
      e.preventDefault();
      setToast({
        isOpen: true,
        title: "이미지는 3개까지 추가할 수 있습니다.",
        text: "",
      });
      return;
    }
  };
  const fileReset = () => {
    if (imageType === "hint" && hintInputRef.current) {
      hintInputRef.current.value = "";
    }
    if (imageType === "answer" && answerInputRef.current) {
      answerInputRef.current.value = "";
    }
  };
  const handleFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    fileReset();
    if (selectedFiles.length === 0) {
      return;
    }

    if (selectedFiles.length > imgCnt) {
      setToast({
        isOpen: true,
        title: "이미지는 3개까지 추가할 수 있습니다.",
        text: "",
      });
    }

    const options = {
      maxSizeMB: 5,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
    };
    const files: File[] = [];
    for (const file of selectedFiles.slice(0, imgCnt)) {
      try {
        files.push(
          file.size > 5 * 1024 * 1024
            ? await getCompressImage(file, options)
            : file
        );
      } catch (error) {
        console.error(error);
        setToast({
          isOpen: true,
          title: "이미지를 처리하지 못했습니다.",
          text: "다른 이미지를 선택해 주세요.",
        });
      }
    }
    setImages((prev) => [...prev, ...files]);
  };

  const handleAddImageBtnClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (!(status?.replaceAll(`"`, "") === "SUBSCRIPTION")) {
      e.preventDefault();
      window.open(subscribeLinkURL, "_blank", "noopener,noreferrer");
      return;
    }
    // 숨겨진 input 클릭 트리거
    if (imageType === "hint") {
      hintInputRef.current?.click();
    } else {
      answerInputRef.current?.click();
    }
  };

  const handleTextAreaChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (imageType === "hint") {
      hintRef.current = e.target.value;
      setCreateHint((prev) => ({
        ...prev,
        contents: hintRef.current,
      }));
    } else {
      answerRef.current = e.target.value;
      setCreateHint((prev) => ({
        ...prev,
        answer: answerRef.current,
      }));
    }
  };

  // 로컬 이미지 삭제
  const deleteLocalImage = (index: number) => {
    const newImages = [...images.slice(0, index), ...images.slice(index + 1)];
    setImages(newImages);
  };
  // 서버 이미지 삭제
  const deleteServerImage = (index: number) => {
    const selectedImages =
      imageType === "hint"
        ? selectedHint.hintImageUrlList
        : selectedHint.answerImageUrlList;
    const serverImages = selectedImages;
    const newImages = [
      ...serverImages.slice(0, index),
      ...serverImages.slice(index + 1),
    ];
    setSelectedHint((prev) => {
      if (imageType === "hint") {
        return { ...prev, hintImageUrlList: newImages };
      }
      return { ...prev, answerImageUrlList: newImages };
    });
  };

  return {
    handleFileInputClick,
    handleFileInputChange,
    handleAddImageBtnClick,
    handleTextAreaChange,
    deleteLocalImage,
    deleteServerImage,
    hintInputRef,
    answerInputRef,
  };
};

export default useImages;
