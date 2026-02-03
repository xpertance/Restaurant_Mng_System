export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import fetch from "node-fetch";

const PRINTER_IP = "192.168.0.110"; // Your printer IP

function buildKOTXml(tableNumber, items) {
  let xml = `<?xml version="1.0" encoding="utf-8"?>`;
  xml += `<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope">`;
  xml += `<s:Body>`;
  xml += `<epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">`;

  xml += `<text lang="en" align="center" bold="true" height="2" width="2">HOTEL MAYUR\n</text>`;
  xml += `<text align="center" bold="true">*** KOT ***\n\n</text>`;
  xml += `<text align="center" bold="true" height="2">TABLE ${tableNumber}\n</text>`;

  xml += `<text>${new Date().toLocaleString()}\n</text>`;
  xml += `<text>--------------------------------\n</text>`;

  xml += `<text bold="true">ITEM                       QTY\n</text>`;
  xml += `<text>--------------------------------\n</text>`;

  items.forEach((item, index) => {
    const name = `${index + 1}. ${item.itemName}`.substring(0, 24);
    const qty = String(item.quantity).padStart(3, " ");
    xml += `<text>${name.padEnd(28)}${qty}\n</text>`;
    if (item.note) {
      xml += `<text> * ${item.note}\n</text>`;
    }
    xml += `<text>--------------------------------\n</text>`;
  });

  xml += `<cut />`;

  xml += `</epos-print>`;
  xml += `</s:Body>`;
  xml += `</s:Envelope>`;

  return xml;
}

export async function POST(request) {
  try {
    const { tableNumber, items } = await request.json();

    const xmlData = buildKOTXml(tableNumber, items);

    const response = await fetch(`http://${PRINTER_IP}/cgi-bin/epos/service.cgi`, {
      method: "POST",
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
      },
      body: xmlData,
    });

    const responseText = await response.text();
    console.log("Printer Response:", responseText);

    return NextResponse.json({ success: true, response: responseText });
  } catch (error) {
    console.error("EPOS PRINT ERROR:", error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
