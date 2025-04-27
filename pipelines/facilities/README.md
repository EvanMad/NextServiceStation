# Facilities data pipeline tool

This is the tool that collects the facilities data for NextServiceStation.co.uk.

`uv run facilities.py` generates `facilities.json` by webscraping.
`uv run upload.py` pushes the data to the database. 

This script targets localhost, so it needs to be ran on the server.