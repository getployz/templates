# SQL Server

Microsoft SQL Server is the relational database behind many .NET and line-of-business apps. This template runs Microsoft's official SQL Server on Linux image with its data on a persistent volume and no public address. Apps in the same project connect with `MSSQL_CONNECTION_STRING`, an ADO.NET connection string, or the `MSSQLHOST`, `MSSQLPORT`, `MSSQLUSER`, `MSSQLPASSWORD` and `MSSQLDATABASE` variables.

## License

SQL Server is proprietary Microsoft software, not open source. You pick the edition at install, and deploying accepts [Microsoft's license terms](https://www.microsoft.com/licensing/docs/view/SQL-Server) for it:

| Edition | Cost | Use |
| --- | --- | --- |
| Express (default) | Free | Production allowed. Up to 50 GB per database on 2025 (10 GB on 2022), the lesser of 1 socket or 4 cores, about 1.4 GB of buffer pool memory. |
| Developer | Free | Every feature, for development and testing only, never production. |
| Standard, EnterpriseCore | Paid | Only with a SQL Server license you own. |

## Versions

Pick one under **Customize** when you install.

| Version | Image | Upstream fixes until |
| --- | --- | --- |
| 2025 (default) | `mcr.microsoft.com/mssql/server:2025-latest` | 7 January 2036 |
| 2022 | `mcr.microsoft.com/mssql/server:2022-latest` | 11 January 2033 |

Dates are the end of extended support from [Microsoft's lifecycle pages](https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2025). SQL Server 2025 upgrades a 2022 database in place, never back, so move between them with a backup and restore.

## What gets deployed

- **mssql**, with the `sa` password you choose at install, memory capped at 2 GB (`MSSQL_MEMORY_LIMIT_MB`), a database named `ployz` created on first start, and a health check that runs `SELECT 1` against it with `sqlcmd`.
- **mssql-data**, a 5 GB volume mounted at `/var/opt/mssql`.

The image is x86 (amd64) only, and SQL Server needs at least 2 GB of memory to start.

## Query it from your browser

Add the [CloudBeaver](../cloudbeaver/README.md) template to the same environment and create a **SQL Server** connection to the mssql service's private address (on its **Settings** in the dashboard), such as `mssql.internal`, port 1433, database `ployz` and user `sa` with your password.
