"""
Call the MyBSS CreateCharge SOAP API (WAROP-00209)
Used by the MyBSS API Wrapper Lambda (SF_BSS_ETL_1). Iterates over every
charge line item in the D4 payload and posts one CreateCharge SOAP call
per item. Communication goes through AWS PrivateLink — no public internet.

SOAP envelope matches the WAROP-00209 spec fields:
  AccountNumber, Msisdn, ChargeCode, Amount, EffectiveDate,
  ChargeType (DBT), ChargeOrigin (ML), EventType (OC),
  BusinessEntity (0), ServiceReceiverType (B)

Requires: pip install requests
"""

import xml.etree.ElementTree as ET
import requests


MYBSS_API_URL = "https://mybss-internal.globe.com.ph/api/soap/CreateCharge"
WSDL_NAMESPACE = "urn:warop-00209"


def build_soap_envelope(charge: dict[str, object]) -> str:
    """Build the SOAP XML envelope for one CreateCharge call."""
    return f"""<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:tns="{WSDL_NAMESPACE}">
  <soap:Body>
    <tns:CreateChargeRequest>
      <AccountNumber>{charge["accountNumber"]}</AccountNumber>
      <Msisdn>{charge["msisdn"]}</Msisdn>
      <ChargeCode>{charge["chargeCode"]}</ChargeCode>
      <Amount>{charge["amount"]}</Amount>
      <EffectiveDate>{charge["effectiveDate"]}</EffectiveDate>
      <ChargeType>{charge.get("chargeType", "DBT")}</ChargeType>
      <ChargeOrigin>{charge.get("chargeOrigin", "ML")}</ChargeOrigin>
      <EventType>{charge.get("eventType", "OC")}</EventType>
      <BusinessEntity>{charge.get("businessEntity", 0)}</BusinessEntity>
      <ServiceReceiverType>{charge.get("serviceReceiverType", "B")}</ServiceReceiverType>
    </tns:CreateChargeRequest>
  </soap:Body>
</soap:Envelope>"""


def parse_charge_id_from_response(response_text: str) -> str:
    """Extract the charge ID returned by a successful CreateCharge response."""
    root = ET.fromstring(response_text)
    ns = {"soap": "http://schemas.xmlsoap.org/soap/envelope/", "tns": WSDL_NAMESPACE}
    node = root.find(".//ChargeId", ns) or root.find(".//chargeId")
    return node.text.strip() if node is not None and node.text else ""


def call_create_charge(charge: dict[str, object], api_key: str) -> str:
    """
    Post one CreateCharge SOAP call.
    Returns the charge ID on success. Raises on HTTP or SOAP fault.
    """
    envelope = build_soap_envelope(charge)
    response = requests.post(
        MYBSS_API_URL,
        data=envelope.encode("utf-8"),
        headers={
            "Content-Type": "text/xml; charset=utf-8",
            "SOAPAction": f"{WSDL_NAMESPACE}#CreateCharge",
            "x-api-key": api_key,
        },
        timeout=30,
    )
    response.raise_for_status()

    if "<soap:Fault>" in response.text:
        raise RuntimeError(f"SOAP Fault: {response.text}")

    return parse_charge_id_from_response(response.text)


if __name__ == "__main__":
    sample_charge = {
        "accountNumber":      "FA-001",
        "msisdn":             "09171234567",
        "chargeCode":         "OTC001",
        "amount":             500.00,
        "effectiveDate":      1743465600,
        "chargeType":         "DBT",
        "chargeOrigin":       "ML",
        "eventType":          "OC",
        "businessEntity":     0,
        "serviceReceiverType": "B",
    }

    print(build_soap_envelope(sample_charge))
    # In Lambda, call: charge_id = call_create_charge(sample_charge, api_key)
