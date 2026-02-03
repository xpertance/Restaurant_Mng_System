export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await req.json();
    const { billText } = body;

    const { printer } = require("node-printer");

    const printerName = "EPSON TM-T(180dpi) Receipt6/usb";

    printer.printDirect({
      data: billText,
      printer: printerName,
      type: "RAW",
      success: function (jobID) {
        console.log("Bill Printed with Job ID:", jobID);
      },
      error: function (err) {
        console.error("Error printing:", err);
      }
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Bill Printing Error:", e);
    return NextResponse.json({ success: false, error: e.message });
  }
}

