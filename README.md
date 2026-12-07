# DS2 — Spring Boot + Angular Order & Stock Management

This folder contains the DS2 Angular frontend (`frontend/`) and the assignment brief
(`DS2_SpringBoot-Angular_Project.pdf`).

The frontend consumes the submitted DS1 Spring Boot REST API from
[MWF9/ds1-spring-bot](https://github.com/MWF9/ds1-spring-bot)
(`categories`, `suppliers`, `customers`, `products`, `orders`, and `stock-movements`)
directly at `http://localhost:8080/api`; the DS1 controllers allow it with `@CrossOrigin(origins = "http://localhost:4200")`.
The UI uses Bootstrap 5, following the course sample (list pages with modal add/edit forms).

See [frontend/README.md](./frontend/README.md) for business context, Angular routes,
backend connection configuration, and build/test commands.

## Team

- Rayen Derbali
- Mouafek Abidi
- Tasnim Mousa
