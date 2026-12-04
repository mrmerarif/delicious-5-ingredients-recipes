import type { Locale } from "@/lib/i18n/config";

export type AccountErrorCode = "nameLength" | "saveFailed";

export type AccountCopy = {
  title: string;
  intro: string;
  profileTitle: string;
  email: string;
  displayName: string;
  displayNameHint: string;
  memberSince: string;
  save: string;
  saved: string;
  shortcutsTitle: string;
  pantry: string;
  community: string;
  mealPlanner: string;
  signOutTitle: string;
  signOutText: string;
  errors: Record<AccountErrorCode, string>;
};

export const accountCopy: Record<Locale, AccountCopy> = {
  en: {
    title: "My account",
    intro: "Manage your profile and jump back into your saved cooking tools.",
    profileTitle: "Profile",
    email: "Email",
    displayName: "Display name",
    displayNameHint: "Shown in the header. Leave empty to show your email.",
    memberSince: "Member since",
    save: "Save changes",
    saved: "Your profile was updated.",
    shortcutsTitle: "Your cooking tools",
    pantry: "My Pantry",
    community: "My community recipes",
    mealPlanner: "Meal Planner",
    signOutTitle: "Sign out",
    signOutText: "Sign out of your account on this device.",
    errors: {
      nameLength: "Display name must be 60 characters or fewer.",
      saveFailed: "We couldn't update your profile. Please try again.",
    },
  },
  es: {
    title: "Mi cuenta",
    intro: "Administra tu perfil y vuelve a tus herramientas de cocina guardadas.",
    profileTitle: "Perfil",
    email: "Correo electrónico",
    displayName: "Nombre visible",
    displayNameHint: "Se muestra en el encabezado. Déjalo vacío para mostrar tu correo.",
    memberSince: "Miembro desde",
    save: "Guardar cambios",
    saved: "Tu perfil fue actualizado.",
    shortcutsTitle: "Tus herramientas de cocina",
    pantry: "Mi despensa",
    community: "Mis recetas de la comunidad",
    mealPlanner: "Planificador de comidas",
    signOutTitle: "Cerrar sesión",
    signOutText: "Cierra la sesión de tu cuenta en este dispositivo.",
    errors: {
      nameLength: "El nombre visible debe tener 60 caracteres o menos.",
      saveFailed: "No pudimos actualizar tu perfil. Inténtalo de nuevo.",
    },
  },
  "pt-BR": {
    title: "Minha conta",
    intro: "Gerencie seu perfil e volte para suas ferramentas de cozinha salvas.",
    profileTitle: "Perfil",
    email: "E-mail",
    displayName: "Nome de exibição",
    displayNameHint: "Aparece no cabeçalho. Deixe vazio para mostrar seu e-mail.",
    memberSince: "Membro desde",
    save: "Salvar alterações",
    saved: "Seu perfil foi atualizado.",
    shortcutsTitle: "Suas ferramentas de cozinha",
    pantry: "Minha despensa",
    community: "Minhas receitas da comunidade",
    mealPlanner: "Planejador de refeições",
    signOutTitle: "Sair",
    signOutText: "Saia da sua conta neste dispositivo.",
    errors: {
      nameLength: "O nome de exibição deve ter até 60 caracteres.",
      saveFailed: "Não foi possível atualizar seu perfil. Tente novamente.",
    },
  },
};

export function isAccountError(value: unknown): value is AccountErrorCode {
  return value === "nameLength" || value === "saveFailed";
}
