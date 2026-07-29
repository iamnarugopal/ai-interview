import { FileExtension } from "@/types/common";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

// import { UseFormSetValue, UseFormWatch } from "react-hook-form";
// export const USA_COUNTRY_CODE = "226";
// export const DEFUALT_COUNTRY_CODE = USA_COUNTRY_CODE;

// export const requestMediaPermissions = async (
//   options: MediaPermissionsOptions,
// ): Promise<MediaStream | null> => {
//   if (
//     typeof window === "undefined" ||
//     !navigator.mediaDevices ||
//     !navigator.mediaDevices.getUserMedia
//   ) {
//     toast.error("Media devices not supported or available.");
//     return null;
//   }
//   const constraints: MediaStreamConstraints = {};
//   if (options.video) constraints.video = options.video;
//   if (options.audio) constraints.audio = options.audio;
//   try {
//     const stream = await navigator.mediaDevices.getUserMedia(constraints);
//     return stream;
//   } catch (error) {
//     // console.error("Media permission denied ❌", error);
//     toast.error(`Permission denied: ${error}`);
//     return null;
//   }
// };

// export const requestMediaList = async (
//   options: MediaPermissionsOptions,
// ): Promise<MediaCategorizedDevices | null> => {
//   try {
//     const availableDevices = await navigator.mediaDevices.enumerateDevices();
//     const categorizedDevices: MediaCategorizedDevices = {};
//     if (options.audio) {
//       categorizedDevices.audioInputs = availableDevices.filter(
//         (device) => device.kind === "audioinput",
//       );
//     }
//     if (options.video) {
//       categorizedDevices.videoInputs = availableDevices.filter(
//         (device) => device.kind === "videoinput",
//       );
//     }
//     if (options.speaker) {
//       categorizedDevices.audioOutputs = availableDevices.filter(
//         (device) => device.kind === "audiooutput",
//       );
//     }
//     return categorizedDevices;
//   } catch (error) {
//     if (error instanceof DOMException) {
//       toast.error(
//         `Permission denied or media device unavailable: ${error.message}`,
//       );
//     } else {
//       toast.error(`An unknown error occurred: ${error}`);
//     }
//     return null;
//   }
// };

// export const formatPhoneNumber = (
//   value: string,
//   isUsa: boolean = false,
// ): string => {
//   let formattedNumber = value.replace(/\D/g, "");
//   if (isUsa) {
//     if (formattedNumber.length > 6) {
//       formattedNumber = `(${formattedNumber.slice(
//         0,
//         3,
//       )}) ${formattedNumber.slice(3, 6)}-${formattedNumber.slice(6, 10)}`;
//     } else if (formattedNumber.length > 3) {
//       formattedNumber = `(${formattedNumber.slice(
//         0,
//         3,
//       )}) ${formattedNumber.slice(3)}`;
//     }
//   }
//   return formattedNumber;
// };

// export const handleFormatPhoneNumber = (
//   code: string,
//   phoneNumber: string | undefined,
//   setValue: UseFormSetValue<any>,
//   phoneNumberKey: string = "phone_number",
// ) => {
//   const isUsa = Number(code) === Number(USA_COUNTRY_CODE);
//   const formattedValue = !!phoneNumber
//     ? formatPhoneNumber(phoneNumber, isUsa)
//     : phoneNumber;
//   setValue(phoneNumberKey, formattedValue); // Set formatted value
// };

// export const convertObjectListToSelectArray = (
//   arr: InputArray,
// ): OutputArray => {
//   return arr.map((a) => {
//     return {
//       label: a[1],
//       value: a[0],
//     };
//   });
// };

// export const convertArrayListToSelectArray = ({
//   data,
//   labelKey,
//   valueKey,
// }: InputArraySelect): OutputArray => {
//   return data.map((a: any) => {
//     if (typeof a !== "string" && !!labelKey && !!valueKey) {
//       return {
//         ...a,
//         label: a[labelKey],
//         value: a[valueKey],
//       };
//     } else {
//       return {
//         label: a,
//         value: a,
//       };
//     }
//   });
// };

// export function extractThumbnail(videoElement: any): string {
//   const canvas = document.createElement("canvas");
//   canvas.width = videoElement.videoWidth;
//   canvas.height = videoElement.videoHeight;
//   const context = canvas.getContext("2d");
//   if (context) {
//     context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
//     const thumbnailUrl = canvas.toDataURL("image/png");
//     return thumbnailUrl;
//   } else {
//     return "";
//   }
// }

// export function getThumbnailUrl(videoElement: any): string {
//   let getThumbnailStr = "";
//   if (videoElement.readyState >= 2) {
//     getThumbnailStr = extractThumbnail(videoElement);
//   } else {
//     videoElement.onloadeddata = () => {
//       getThumbnailStr = extractThumbnail(videoElement);
//     };
//   }
//   return getThumbnailStr;
// }

// export function getFileNameFromURL(url: string): string {
//   let name = "";
//   if (url) {
//     const parts = url.split("/");
//     name = parts[parts.length - 1];
//   }
//   return name;
// }

// /**
//  * Convert UTC datetime to local time
//  * @param utcDate string (e.g. "2024-05-20T14:30:00Z")
//  * @param format string (optional) output format, default = 'MM/DD/YYYY hh:mm A'
//  */
export const convertUTCToLocal = (
  utcDate: string,
  format = "MM/DD/YYYY hh:mm A",
) => {
  return dayjs.utc(utcDate).local().format(format);
};

export function validateFileExtensions(
  input: File | FileList | null,
  allowedExtensions: FileExtension[],
  maxFileSize?: number,
): boolean {
  const formatFileSize = (size: number): string => {
    return size < 1024 * 1024
      ? `${Math.ceil(size / 1024)} KB`
      : `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };

  const checkExtension = (file: File): boolean => {
    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    if (
      fileExtension &&
      allowedExtensions.includes(fileExtension as FileExtension)
    ) {
      if (maxFileSize && file.size > maxFileSize) {
        toast.error(
          `File size exceeds the limit: ${
            file.name
          }. Maximum allowed size is ${formatFileSize(maxFileSize)}.`,
          {
            toastId: "FileUploadError",
          },
        );
        return false;
      }
      return true;
    } else {
      toast.error(
        `Invalid file type: ${
          file.name
        }. Only the following types are allowed: ${allowedExtensions.join(
          ", ",
        )}`,
        {
          toastId: "FileUploadError",
        },
      );
      return false;
    }
  };

  if (input instanceof File) {
    return checkExtension(input);
  } else if (input instanceof FileList) {
    for (let i = 0; i < input.length; i++) {
      if (!checkExtension(input[i])) {
        return false;
      }
    }
    return true;
  } else {
    toast.error("Please provide a valid file.");
    return false;
  }
}

export const fileSizeToMB = (size: number) => {
  const MB = `${Math.floor(size / 1024 / 1024)} MB`;
  return MB;
};

export const isValidHex = (value: string) =>
  /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value);

export function formatSecondsToHHMMSS(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}

export function formatSecondsToMMSS(seconds: number): string {
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${pad(minutes)}:${pad(secs)}`;
}
