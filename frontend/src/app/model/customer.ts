/** Mirrors com.mwf9.projet.model.Customer (the "orders" list is @JsonIgnore on the backend). */
export interface Customer {
  id?: number; // Long
  firstName: string; // @NotBlank
  lastName: string; // @NotBlank
  email: string; // @NotBlank @Email, unique
  phone?: string | null; // max 30
  city?: string | null;
}
