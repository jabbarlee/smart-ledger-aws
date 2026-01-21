import { NextRequest, NextResponse } from 'next/server';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

export async function GET(request: NextRequest) {
  try {
    // Get optional 'since' query parameter for polling
    const searchParams = request.nextUrl.searchParams;
    const sinceTimestamp = searchParams.get('since');

    // Initialize DynamoDB client
    const client = new DynamoDBClient({
      region: process.env.NEXT_PUBLIC_AWS_REGION,
      credentials: {
        accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || '',
      },
    });

    const docClient = DynamoDBDocumentClient.from(client);

    // Scan the Expenses table
    const command = new ScanCommand({
      TableName: 'Expenses',
    });

    const response = await docClient.send(command);
    let items = response.Items || [];

    // Filter by timestamp if 'since' parameter is provided
    if (sinceTimestamp) {
      const sinceTime = parseInt(sinceTimestamp, 10);
      items = items.filter((item) => {
        // Check if item has a timestamp field (createdAt, timestamp, uploadedAt, etc.)
        const itemTimestamp = 
          item.createdAt || 
          item.timestamp || 
          item.uploadedAt || 
          item.Timestamp ||
          item.CreatedAt ||
          0;
        
        // Handle both string and number timestamps
        const itemTime = typeof itemTimestamp === 'string' 
          ? new Date(itemTimestamp).getTime() 
          : parseInt(String(itemTimestamp), 10);
        
        return itemTime > sinceTime;
      });
    }

    return NextResponse.json({
      success: true,
      data: items,
      count: items.length,
      lastUpdated: Date.now(),
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch expenses',
      },
      { status: 500 }
    );
  }
}
