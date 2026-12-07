/** Mirrors com.mwf9.projet.model.Category (the "products" list is @JsonIgnore on the backend). */
export interface Category {
  id?: number; // Long
  name: string; // @NotBlank, max 100, unique
  description?: string | null; // max 255
}
