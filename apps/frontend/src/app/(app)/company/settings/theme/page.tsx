"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FaPen, FaTrash } from "react-icons/fa";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "react-toastify";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { SelectDataProps } from "@/types/common";
import Loader from "@/components/ui/loader";
import NotFound from "@/components/ui/not-found";
import { HexColorPicker } from "react-colorful";
import {
  useGetThemesQuery,
  useCreateThemeMutation,
  useUpdateThemeMutation,
  useDeleteThemeMutation,
} from "@/services/theme";
import { Badge } from "@/components/ui/badge";
import ReactSelect from "@/components/ui/ReactSelect";
import { YesOrNoOptions } from "@/utils/constant";
import { ThemeProps } from "@/types/theme";
import { isValidHex } from "@/utils/common";

interface FormInputs {
  title: string;
  theme_color: string;
  logo: string;
  company_name: string | null;
  is_default: SelectDataProps | null;
}

const CustomBranding = () => {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<FormInputs>({
    defaultValues: {
      theme_color: "#007595",
    },
  });

  const {
    data: themelist,
    refetch,
    isLoading: themeListLoading,
  } = useGetThemesQuery();
  const [createTheme, { isLoading: createThemeLoading }] =
    useCreateThemeMutation();
  const [updateTheme, { isLoading: updateThemeLoading }] =
    useUpdateThemeMutation();
  const [deleteTheme, { isLoading: deleteThemeLoading }] =
    useDeleteThemeMutation();

  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState(false);
  const [editBrandingData, setEditBrandingData] = useState<ThemeProps | null>(
    null,
  );
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<string | null>(
    null,
  );
  const [isShowColorPicker, setIsShowColorPicker] = useState<boolean>(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const brandingModalOpen = () => {
    setIsBrandingModalOpen(true);
  };
  const brandingModalClose = () => {
    setIsBrandingModalOpen(false);
    setEditBrandingData(null);
    reset({
      logo: "",
      theme_color: "#000000",
      title: "",
    });
    setIsShowColorPicker(false);
  };

  const confirmModalOpen = (id: string) => {
    setIsConfirmModalOpen(id);
  };
  const confirmModalClose = () => setIsConfirmModalOpen(null);
  const toggleColorPicker = () => setIsShowColorPicker((prev) => !prev);

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      const formdata = new FormData();
      const formData = data as Record<string, any>;
      for (const key in formData) {
        if (key === "is_default") {
          const value = formData[key]?.value;
          if (value !== undefined && value !== null && value !== "") {
            formdata.append(key, value);
          }
        } else if (key === "logo") {
          const file = formData[key]?.[0];
          if (file instanceof File) {
            formdata.append(key, file);
          }
        } else {
          const value = formData[key];
          if (value !== undefined && value !== null && value !== "") {
            // 👈 add empty string check
            formdata.append(key, value);
          }
        }
      }
      const isEdit =
        !!editBrandingData && !!Object.keys(editBrandingData).length;
      const res = isEdit
        ? await updateTheme({
            data: formdata,
            id: Number(editBrandingData?.id),
          }).unwrap()
        : await createTheme(formdata).unwrap();
      if (res && res?.success) {
        toast.success(res?.message);
        reset();
        refetch();
        brandingModalClose();
      } else {
        const errorMessage =
          typeof res === "string" ? res : "Something went wrong!";
        throw new Error(errorMessage);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      if (!isConfirmModalOpen) return;
      const res = await deleteTheme(Number(isConfirmModalOpen)).unwrap();
      if (res?.success) {
        toast.success(res?.message);
        refetch();
        confirmModalClose();
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message);
    }
  };

  const editData = (item: ThemeProps) => {
    setEditBrandingData(item);
    reset({
      theme_color: item?.theme_color,
      title: item?.title,
      company_name: item?.company_name,
      is_default: YesOrNoOptions.find(
        (option) => option.value === item?.is_default,
      ),
    });
    brandingModalOpen();
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setIsShowColorPicker(false); // hide if clicked outside
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <div className="rounded-xl border border-white/8 bg-[#111a22] p-3 md:p-6">
        <div className="flex mb-3 md:mb-8">
          <div className="grow">
            <h5 className="mb-2 font-semibold text-slate-100">Custom Brandings</h5>
            <p className="text-sm text-slate-400">
              Create themes with a custom logo, button colors and company name
              to use on your interviews
            </p>
          </div>
          {themelist && themelist?.data && themelist?.data?.length > 0 && (
            <div className="shrink">
              <Button type="button" size={"lg"} onClick={brandingModalOpen}>
                Create a new theme
              </Button>
            </div>
          )}
        </div>

        <div>
          {themeListLoading ? (
            <Loader />
          ) : (
            <>
              {themelist && themelist?.data && themelist?.data?.length > 0 ? (
                <div className="mt-4 flex flex-col gap-4 border-t border-white/8 pt-4">
                  {themelist?.data?.map((item, index) => (
                    <div className="rounded-xl border border-white/8 bg-white/3 p-4" key={index}>
                      <div className="flex flex-col gap-5 md:gap-7 sm:items-center sm:flex-row md:flex-col md:items-stretch lg:flex-row lg:items-center lg:gap-20">
                        <div className="shrink-0 relative w-37.5 h-17.5">
                          <Image
                            src={item?.logo || "/images/icon.png"}
                            className={`object-contain ${!item?.logo ? "opacity-25 grayscale" : ""}`}
                            alt="Logo"
                            fill
                            sizes="150px"
                          />
                        </div>

                        <div className="grow flex gap-5 items-center">
                          <div className="grow">
                            <Label className="text-slate-500">
                              {item?.title}
                            </Label>
                            <div className="text-xl font-bold flex items-center gap-4">
                              {item?.company_name}{" "}
                              <span
                                className="w-6 h-6 inline-block rounded-full border"
                                style={{
                                  backgroundColor: item?.theme_color ?? "",
                                  borderColor: item?.theme_color ?? "",
                                }}
                              ></span>
                            </div>
                            {item?.is_default == 1 && (
                              <div className="mt-2">
                                <Badge variant={"secondary"}>Default</Badge>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-3 shrink-0">
                            <Button
                              type="button"
                              variant={"ghost"}
                              size="icon"
                              className="rounded-full text-slate-500"
                              onClick={() => editData(item)}
                              title="Edit"
                            >
                              <FaPen />
                            </Button>
                            <Button
                              type="button"
                              variant={"ghost"}
                              size="icon"
                              className="rounded-full text-slate-500"
                              onClick={() => confirmModalOpen(String(item?.id))}
                              title="Delete"
                            >
                              <FaTrash />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <NotFound title="No theme aded yet" />
                </div>
              )}

              {(!themelist || themelist?.data?.length === 0) && (
                <div
                  className={`mt-4  ${
                    themelist && themelist?.data && themelist?.data?.length > 0
                      ? ""
                      : "text-center mt-6"
                  }`}
                >
                  <Button type="button" size={"lg"} onClick={brandingModalOpen}>
                    Create a new theme
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Dialog open={isBrandingModalOpen} onOpenChange={brandingModalClose}>
        <DialogContent className="sm:max-w-125">
          <DialogHeader>
            <DialogTitle>
              {!!editBrandingData && !!Object.keys(editBrandingData).length
                ? "Update"
                : "Create new"}{" "}
              theme
            </DialogTitle>
            <DialogDescription className="mt-2">
              Upload a company logo, set a primary color and set a custom
              company name for this theme
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="flex flex-col gap-5">
                <div>
                  <Label>
                    Theme Name <span className="text-destructive">*</span>
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1 mb-2 italic">
                    This name will appear in the Theme dropdown, allowing you to
                    select which theme to apply to the interview screen.
                  </p>
                  <Input
                    type="text"
                    {...register("title", {
                      required: "Theme name is required",
                    })}
                  />
                  {errors?.title && (
                    <div className="form-error">{errors?.title?.message}</div>
                  )}
                </div>
                <div>
                  <Label>Custom Company Name (optional)</Label>
                  <p className="text-xs text-muted-foreground mt-1 mb-2 italic">
                    Enter the company name you want to display to the candidate,
                    if it's different from your registered company name.
                  </p>
                  <Input
                    type="text"
                    {...register("company_name", {
                      required: false,
                    })}
                  />
                  {errors?.company_name && (
                    <div className="form-error">
                      {errors?.company_name?.message}
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <div>
                      <Label>Upload a logo (optional)</Label>
                    </div>
                    {!!editBrandingData?.logo && (
                      <div>
                        <Button
                          className="rounded-full h-auto py-1 text-xs"
                          asChild
                        >
                          <a href={editBrandingData?.logo} target="_blank">
                            View Logo
                          </a>
                        </Button>
                      </div>
                    )}
                  </div>
                  <Input
                    type="file"
                    {...register("logo", {
                      required: false,
                    })}
                  />
                  {errors?.logo && (
                    <div className="form-error">{errors?.logo?.message}</div>
                  )}
                </div>
                <div className="flex gap-4">
                  <div className="w-50">
                    <Label>
                      Theme color <span className="text-destructive">*</span>
                    </Label>
                    <Controller
                      name="theme_color"
                      control={control}
                      rules={{
                        required: "Theme color is required.",
                        validate: (value) =>
                          isValidHex(value) ||
                          "Please enter a valid hex color (e.g. #000000 or #fff).",
                        maxLength: {
                          message:
                            "Hex color colde should not be long than 7 characters.",
                          value: 7,
                        },
                      }}
                      render={({ field }) => (
                        <div className="relative" ref={pickerRef}>
                          <div className="w-full h-10 flex gap-3">
                            <div
                              role="button"
                              className="w-30 h-full border rounded-sm"
                              style={{ backgroundColor: field.value }}
                              onClick={toggleColorPicker}
                            ></div>{" "}
                            <div className="grow">
                              <Input
                                type="text"
                                className="h-full w-full"
                                value={field.value}
                                onChange={field.onChange}
                                maxLength={7}
                              />
                            </div>
                          </div>
                          {isShowColorPicker && (
                            <div className="absolute bottom-full mb-2">
                              <HexColorPicker
                                color={field.value}
                                onChange={field.onChange}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    />
                    {errors?.theme_color && (
                      <div className="form-error">
                        {errors?.theme_color?.message}
                      </div>
                    )}
                  </div>

                  <div className="grow">
                    <Label>
                      Is Default Theme{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Controller
                      control={control}
                      name="is_default"
                      rules={{ required: "Is default is required" }}
                      render={({ field }) => (
                        <ReactSelect
                          {...field}
                          options={YesOrNoOptions}
                          placeholder="Select Default"
                          instanceId="is_default"
                          onChange={field.onChange}
                        />
                      )}
                    />
                    {errors?.is_default && (
                      <div className="form-error">
                        {String(
                          errors?.is_default?.value?.message ??
                            errors?.is_default?.message ??
                            "",
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="">
                  <Button
                    type="submit"
                    disabled={updateThemeLoading || createThemeLoading}
                  >
                    {!!editBrandingData &&
                    !!Object.keys(editBrandingData).length ? (
                      <>{updateThemeLoading ? "Updating..." : "Update"}</>
                    ) : (
                      <>{createThemeLoading ? "Submitting..." : "Submit"}</>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </DialogBody>
        </DialogContent>
      </Dialog>

      <Dialog open={!!isConfirmModalOpen} onOpenChange={confirmModalClose}>
        <DialogContent className="sm:max-w-125">
          <DialogHeader>
            <DialogTitle>Delete</DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to delete this theme?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex gap-3">
              <Button
                onClick={handleDelete}
                type="button"
                disabled={deleteThemeLoading}
              >
                {deleteThemeLoading ? "Deleting..." : "Delete"}
              </Button>
              <Button
                type="button"
                variant={"outline"}
                disabled={deleteThemeLoading}
                onClick={confirmModalClose}
              >
                Close
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CustomBranding;
