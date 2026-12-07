/** Mirrors dto.ApiError: the JSON body of every error returned by the Spring Boot API. */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  details?: Record<string, string> | null; // field → message, only for 400 validation errors
}
