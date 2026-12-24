"use client";

import Swal from "sweetalert2";

const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 3200,
  timerProgressBar: true,
  customClass: {
    popup: "!rounded-2xl !border !border-emerald-100 !bg-white !shadow-lg !text-stone-900",
  },
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer;
    toast.onmouseleave = Swal.resumeTimer;
  },
});

export const toastSuccess = (title: string, text?: string) =>
  Toast.fire({
    icon: "success",
    title,
    ...(text ? { text } : {}),
  });

export const toastError = (title: string, text?: string) =>
  Toast.fire({
    icon: "error",
    title,
    ...(text ? { text } : {}),
  });

export const toastInfo = (title: string, text?: string) =>
  Toast.fire({
    icon: "info",
    title,
    ...(text ? { text } : {}),
  });

export const alertSuccess = (title: string, text?: string) =>
  Swal.fire({
    icon: "success",
    title,
    text,
    confirmButtonColor: "#0f5132",
    customClass: { popup: "!rounded-2xl" },
  });

export const alertError = (title: string, text?: string) =>
  Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonColor: "#0f5132",
    customClass: { popup: "!rounded-2xl" },
  });

export const confirmAction = async ({
  title,
  text,
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
}: {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> => {
  const result = await Swal.fire({
    icon: danger ? "warning" : "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: danger ? "#dc2626" : "#0f5132",
    cancelButtonColor: "#6b7280",
    reverseButtons: true,
    customClass: { popup: "!rounded-2xl" },
  });
  return result.isConfirmed;
};

export const promptReason = async ({
  title,
  text,
  placeholder = "Enter a brief reason...",
  confirmText = "Submit",
}: {
  title: string;
  text?: string;
  placeholder?: string;
  confirmText?: string;
}): Promise<string | null> => {
  const result = await Swal.fire({
    icon: "warning",
    title,
    text,
    input: "textarea",
    inputPlaceholder: placeholder,
    showCancelButton: true,
    confirmButtonText: confirmText,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#6b7280",
    reverseButtons: true,
    customClass: { popup: "!rounded-2xl" },
    inputValidator: (value) => {
      if (!value || !value.trim()) {
        return "Please provide a reason.";
      }
      return null;
    },
  });
  return result.isConfirmed ? String(result.value).trim() : null;
};
