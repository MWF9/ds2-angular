/** Mirrors com.mwf9.projet.model.Supplier (the "products" set is @JsonIgnore on the backend). */
export interface Supplier {
  id?: number; // Long
  name: string; // @NotBlank, max 150
  email: string; // @NotBlank @Email
  phone?: string | null; // max 30
}
