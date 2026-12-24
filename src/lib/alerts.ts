import Swal from 'sweetalert2';

interface ConfirmOptions {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
}

const confirmButtonColors = {
  danger: '#dc2626',
  warning: '#d97706',
  primary: '#059669',
};

export async function confirmAction({
  title,
  text,
  confirmText = 'Yes, continue',
  cancelText = 'Cancel',
  variant = 'danger',
}: ConfirmOptions): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon: variant === 'primary' ? 'question' : 'warning',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: confirmButtonColors[variant],
    cancelButtonColor: '#64748b',
    reverseButtons: true,
    focusCancel: true,
  });

  return result.isConfirmed;
}
