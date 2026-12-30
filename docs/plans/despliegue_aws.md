# Despliegue de loans_node en AWS

**Estado:** en curso (30/12/2026). LL-24 implementado en la carpeta local, sin commit. No se creó nada en AWS.
**Criterio de Jose:** uso personal, menor costo posible, dentro de AWS para ganar experiencia.
**HU:** https://huancaancajima.atlassian.net/browse/LL-23 (diseñada para ECS Express; hay que ajustarla)
**Plan completo (costos, variables y fuentes):** https://claude.ai/artifact/MRbjCSKUWGg2qKFc6cgyqY

## Decisiones

- Propuesta, falta confirmar: una EC2 t4g.small (ARM64) en us-east-1 con Docker Compose: API, PostgreSQL y Caddy (HTTPS). Unos 6 USD al mes con la prueba gratuita de t4g.small.
- Datos: se copia la base actual con `pg_dump`, junto con la carpeta `uploads/`. Se mantiene el mismo `secretSalt`, porque las contraseñas dependen de él. La versión de PostgreSQL del servidor debe ser igual o mayor a la local.
- HTTPS: subdominio gratuito (p. ej. DuckDNS), porque no hay dominio propio.
- Cuenta de AWS nueva: 100 USD de crédito al registrarse. El plan gratuito cierra la cuenta a los 6 meses si no se pasa al plan de pago.
- Secretos en Parameter Store. Acceso por Session Manager, sin SSH. Backup diario con `pg_dump` a S3.

## Hallazgos que no estaban en la HU

- Ningún seeder crea el usuario administrador ni los catálogos base. No bloquea, porque se copia la base actual.
- Falta `TZ=America/Lima`: el calendario calcula la semana con la hora del servidor.
- Con un usuario sin permiso de escritura, la app se caía al crear `logs/` (EACCES). Resuelto en LL-24 con `NODE_ENV=production`.

## Pasos

- [ ] LL-24 Preparar el código (hecho en local, falta revisión y PR)
- [ ] LL-25 Dockerfile, docker-compose y prueba local
- [ ] LL-26 Cuenta, presupuesto y ECR
- [ ] Aprobación de Jose para crear la instancia
- [ ] EC2, rol de IAM y security group
- [ ] Secretos, primer despliegue y restauración de la base
- [ ] Backup a S3 y restauración de prueba
- [ ] Alarma y Flutter
- [ ] LL-33 Despliegue automático
