"""
Smart Bin - AWS Lambda Backend Service
Connects to Amazon DynamoDB for User Points, Disposal Logs, and Rewards
"""

import json
import os
import time
from decimal import Decimal
import boto3
from boto3.dynamodb.conditions import Key

# Initialize DynamoDB resources
dynamodb = boto3.resource('dynamodb')

USERS_TABLE_NAME = os.environ.get('USERS_TABLE', 'SmartBinUsers')
DISPOSALS_TABLE_NAME = os.environ.get('DISPOSALS_TABLE', 'SmartBinDisposals')
REDEMPTIONS_TABLE_NAME = os.environ.get('REDEMPTIONS_TABLE', 'SmartBinRedemptions')

users_table = dynamodb.Table(USERS_TABLE_NAME)
disposals_table = dynamodb.Table(DISPOSALS_TABLE_NAME)
redemptions_table = dynamodb.Table(REDEMPTIONS_TABLE_NAME)

# Standard CORS response headers
CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token",
    "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT,DELETE"
}

def decimal_serializer(obj):
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    raise TypeError

def build_response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body, default=decimal_serializer)
    }

def lambda_handler(event, context):
    http_method = event.get('httpMethod', 'GET')
    path = event.get('path', '/')

    # Handle CORS Preflight OPTIONS requests
    if http_method == 'OPTIONS':
        return build_response(200, {"message": "CORS preflight OK"})

    try:
        # Route 1: Health check
        if path.endswith('/health') and http_method == 'GET':
            return build_response(200, {
                "status": "HEALTHY",
                "service": "Smart Bin AWS Cloud Gateway",
                "serverTime": int(time.time()),
                "version": "1.0.0"
            })

        # Route 2: Record Disposal & Award Points
        if path.endswith('/disposal') and http_method == 'POST':
            body = json.loads(event.get('body') or '{}')
            user_id = body.get('userId', 'usr_anonymous')
            record_id = body.get('recordId', f"disp_{int(time.time()*1000)}")
            points = int(body.get('pointsAwarded', 15))
            timestamp = body.get('timestamp', time.strftime('%Y-%m-%dT%H:%M:%SZ'))

            # 1. Put item in SmartBinDisposals table
            disposal_item = {
                'userId': user_id,
                'timestamp': timestamp,
                'recordId': record_id,
                'userEmail': body.get('userEmail', ''),
                'binId': body.get('binId', 'BIN-UNKNOWN'),
                'binName': body.get('binName', 'Smart Bin Station'),
                'itemName': body.get('itemName', 'Recyclable Item'),
                'itemCategory': body.get('itemCategory', 'Plastic'),
                'pointsAwarded': points,
                'co2SavedKg': Decimal(str(body.get('co2SavedKg', 0.12)))
            }
            disposals_table.put_item(Item=disposal_item)

            # 2. Increment user's points atomically in SmartBinUsers table
            users_table.update_item(
                Key={'userId': user_id},
                UpdateExpression="ADD points :pts, itemsRecycled :one SET lastUpdated = :now, userEmail = if_not_exists(userEmail, :email)",
                ExpressionAttributeValues={
                    ':pts': points,
                    ':one': 1,
                    ':now': timestamp,
                    ':email': body.get('userEmail', '')
                }
            )

            return build_response(201, {
                "success": True,
                "message": f"Successfully logged disposal and awarded {points} points!",
                "awsId": record_id
            })

        # Route 3: Redeem Reward & Deduct Points
        if path.endswith('/redeem') and http_method == 'POST':
            body = json.loads(event.get('body') or '{}')
            user_id = body.get('userId')
            cost = int(body.get('pointsDeducted', 0))
            voucher_code = body.get('voucherCode', f"ECO-{int(time.time())}")
            timestamp = body.get('timestamp', time.strftime('%Y-%m-%dT%H:%M:%SZ'))

            if not user_id:
                return build_response(400, {"error": "Missing userId in request body"})

            # Store redemption in SmartBinRedemptions table
            redemption_item = {
                'userId': user_id,
                'voucherCode': voucher_code,
                'sponsorId': body.get('sponsorId', ''),
                'sponsorName': body.get('sponsorName', ''),
                'rewardTitle': body.get('rewardTitle', ''),
                'pointsCost': cost,
                'timestamp': timestamp
            }
            redemptions_table.put_item(Item=redemption_item)

            # Deduct points from user
            users_table.update_item(
                Key={'userId': user_id},
                UpdateExpression="ADD points :negPts SET lastUpdated = :now",
                ExpressionAttributeValues={
                    ':negPts': -abs(cost),
                    ':now': timestamp
                }
            )

            return build_response(200, {
                "success": True,
                "voucherCode": voucher_code,
                "message": "Redemption registered on AWS DynamoDB!"
            })

        # Route 4: Sync User Profile
        if path.endswith('/user') and http_method in ['PUT', 'POST']:
            body = json.loads(event.get('body') or '{}')
            user_id = body.get('userId')
            if not user_id:
                return build_response(400, {"error": "Missing userId"})

            users_table.put_item(Item={
                'userId': user_id,
                'name': body.get('name', 'Eco Hero'),
                'email': body.get('email', ''),
                'points': int(body.get('points', 0)),
                'co2SavedKg': Decimal(str(body.get('co2SavedKg', 0))),
                'itemsRecycled': int(body.get('itemsRecycled', 0)),
                'tier': body.get('tier', 'Green Guardian'),
                'lastActive': body.get('lastActive', time.strftime('%Y-%m-%dT%H:%M:%SZ'))
            })

            return build_response(200, {"success": True, "message": "User profile synced to AWS DynamoDB."})

        # Default fallback
        return build_response(404, {"error": f"Endpoint not found: {http_method} {path}"})

    except Exception as e:
        print(f"Error handling request: {str(e)}")
        return build_response(500, {"error": "Internal Server Error", "details": str(e)})
