# Separate review companion

Run the review application from its own private checkout on the same Docker host as openGym. Keep its Compose project, password, database, video storage and HTTPS hostname separate. The companion uses host loopback port 8081 by default; openGym retains its existing port and configuration. Follow the private companion repository's Docker setup guide. Do not commit private application data, credentials, videos or source here. No changes to the openGym main branch are required.
