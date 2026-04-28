import os
from google.cloud import bigquery


class BigQueryService:
    """Load/query large datasets via BigQuery."""

    def __init__(self):
        self._project = os.getenv("GOOGLE_CLOUD_PROJECT")
        self._dataset = os.getenv("BIGQUERY_DATASET", "fairlens_data")

    def client(self) -> bigquery.Client:
        return bigquery.Client(project=self._project)

    def table_uri(self, table_id: str) -> str:
        return f"{self._project}.{self._dataset}.{table_id}"

    def query_to_dataframe(self, sql: str):
        import pandas as pd

        return self.client().query(sql).to_dataframe()
