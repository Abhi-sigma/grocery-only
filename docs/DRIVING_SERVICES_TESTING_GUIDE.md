# Driving Services Testing Guide

This guide provides comprehensive testing instructions for the new driving services feature implemented in the Home Meals platform.

## Overview

The driving services system allows:
- **Customers** to request driving services with multiple pickup/destination addresses
- **Drivers** to register with minimal verification (phone + photo) and respond to requests
- **Platform** to facilitate connections with push notifications and route calculations

## Prerequisites

1. **Database Migration**: Ensure the driving services migration has been run
2. **API Server**: Backend server running with driving services routes integrated
3. **Frontend**: Web application with all driving service pages available
4. **Test Users**: At least 2 user accounts (one for customer, one for driver)

## Testing Scenarios

### 1. Driver Registration Flow

#### Test Case 1.1: Complete Driver Registration
**Steps:**
1. Log in as a regular user
2. Navigate to "Become Driver" in the header menu
3. Fill out the registration form:
   - Phone: +1 (555) 123-4567
   - Bio: "Experienced driver with 5+ years"
   - Upload a profile photo (< 5MB)
   - Vehicle Type: Car
   - License Plate: ABC-1234
   - Make/Model: Toyota Camry
   - Year: 2020
   - Color: Silver
   - Rate per KM: $2.50
   - Rate per Hour: $25.00
   - Minimum Fare: $15.00
   - Service Types: Personal Driver, Delivery
   - Availability: Monday-Friday 9AM-5PM
4. Submit the form

**Expected Results:**
- Form submits successfully
- Redirect to driver dashboard
- Success message displayed
- Driver profile created in database

#### Test Case 1.2: Driver Registration Validation
**Steps:**
1. Try to submit form without required fields (phone, photo)
2. Try to upload a photo > 5MB
3. Try invalid phone number format

**Expected Results:**
- Appropriate validation errors displayed
- Form does not submit until all required fields are valid

### 2. Driving Service Request Flow

#### Test Case 2.1: Create Basic Driving Request
**Steps:**
1. Log in as a customer (different from driver)
2. Navigate to "Request Driver" in header menu
3. Fill out request form:
   - Service Type: Personal Driver
   - Passengers: 2
   - Pickup Date/Time: Tomorrow 10:00 AM
   - Pickup Address: "123 Main St, City"
   - Destination Address: "456 Oak Ave, City"
   - Duration: 2 hours
   - Special Instructions: "Please call when arrived"
4. Click "Calculate Route & Estimate"
5. Submit the request

**Expected Results:**
- Route calculation shows placeholder data
- Request submitted successfully
- Redirect to My Orders page
- Push notification sent to available drivers

#### Test Case 2.2: Multi-Stop Request
**Steps:**
1. Create a new driving request
2. Add multiple pickup addresses using "Add Another Pickup"
3. Add multiple destination addresses
4. Enable "Require driver license verification"
5. Submit request

**Expected Results:**
- Multiple addresses handled correctly
- License verification flag saved
- Route calculation accounts for multiple stops

### 3. Driver Dashboard Flow

#### Test Case 3.1: View Available Requests
**Steps:**
1. Log in as registered driver
2. Navigate to "Driver Dashboard"
3. View "Available Requests" tab

**Expected Results:**
- Dashboard loads successfully
- Driver profile information displayed
- Available requests shown with all details
- Request cards show pickup/destination, time, passenger count

#### Test Case 3.2: Respond to Request
**Steps:**
1. On driver dashboard, click "Respond to Request" on an available request
2. Fill out response form:
   - Price Offer: $45.00
   - Estimated Pickup Time: Select appropriate time
   - Message: "I'll be there 5 minutes early"
3. Submit response

**Expected Results:**
- Response submitted successfully
- Request moves to "My Responses" tab
- Push notification sent to customer
- Request status updated in database

### 4. Customer Order Management

#### Test Case 4.1: View Driving Requests in My Orders
**Steps:**
1. Log in as customer who created driving request
2. Navigate to "My Orders"
3. View driving service requests and received offers

**Expected Results:**
- Driving requests displayed alongside other orders
- Driver responses/offers shown
- Accept/Reject buttons available for offers

### 5. Push Notifications Testing

#### Test Case 5.1: Driver Notification Flow
**Steps:**
1. Register device token for driver user
2. Create a new driving request as customer
3. Check driver receives push notification

**Expected Results:**
- Driver receives real-time notification about new request
- Notification includes basic request details

#### Test Case 5.2: Customer Notification Flow
**Steps:**
1. Driver responds to customer's request
2. Check customer receives notification

**Expected Results:**
- Customer notified of new driver response
- Notification includes driver offer details

### 6. Route Calculation Testing

#### Test Case 6.1: Basic Route Calculation
**Steps:**
1. Create driving request with valid addresses
2. Click "Calculate Route & Estimate"

**Expected Results:**
- Placeholder route data returned:
  - Distance in KM
  - Estimated duration in minutes
  - Cost estimate range
- No errors in calculation

### 7. Error Handling Testing

#### Test Case 7.1: Invalid Addresses
**Steps:**
1. Enter invalid/non-existent addresses
2. Try to calculate route

**Expected Results:**
- Appropriate error message displayed
- System handles gracefully without crashing

#### Test Case 7.2: Unauthorized Access
**Steps:**
1. Try to access driver dashboard without being registered as driver
2. Try to access driving pages without being logged in

**Expected Results:**
- Appropriate error messages
- Redirect to registration or login as needed

### 8. Database Integration Testing

#### Test Case 8.1: Data Persistence
**Steps:**
1. Complete driver registration
2. Create driving request
3. Submit driver response
4. Check database tables:
   - `drivers`
   - `driver_services`
   - `driver_availability`
   - `driving_requests`
   - `driver_responses`

**Expected Results:**
- All data saved correctly in respective tables
- Foreign key relationships maintained
- JSON fields (availability, service_types) stored properly

### 9. UI/UX Testing

#### Test Case 9.1: Responsive Design
**Steps:**
1. Test all driving service pages on different screen sizes
2. Check mobile navigation menu includes driving links

**Expected Results:**
- Pages responsive on mobile, tablet, desktop
- Forms usable on all screen sizes
- Navigation accessible on mobile

#### Test Case 9.2: Form Validation UX
**Steps:**
1. Test all form validations
2. Check error message display
3. Test success message display

**Expected Results:**
- Clear, helpful error messages
- Success messages provide next steps
- Form state preserved during validation errors

## API Endpoint Testing

### Manual API Testing (using curl or Postman)

#### Driver Registration
```bash
POST /api/driving/drivers/register
Content-Type: multipart/form-data
Authorization: Bearer <user_token>

Form Data:
- phone: "+1555123456"
- bio: "Test driver"
- profile_photo: <image_file>
- vehicle_type: "car"
- base_rate_per_km: 2.50
- service_types: ["personal_driver"]
- availability: {"monday": {"available": true, "start_time": "09:00", "end_time": "17:00"}}
```

#### Create Driving Request
```bash
POST /api/driving/requests
Content-Type: application/json
Authorization: Bearer <user_token>

{
  "service_type": "personal_driver",
  "pickup_addresses": ["123 Main St"],
  "destination_addresses": ["456 Oak Ave"],
  "pickup_datetime": "2025-01-04T10:00:00Z",
  "passenger_count": 2,
  "special_instructions": "Test request"
}
```

#### Driver Response
```bash
POST /api/driving/requests/:requestId/respond
Content-Type: application/json
Authorization: Bearer <driver_token>

{
  "offered_price": 45.00,
  "estimated_pickup_time": "2025-01-04T09:45:00Z",
  "message": "I'll be there early"
}
```

## Performance Testing

### Load Testing Scenarios
1. **Multiple simultaneous driver registrations**
2. **High volume of driving requests**
3. **Concurrent driver responses to same request**
4. **Push notification delivery under load**

## Security Testing

### Authentication Testing
1. Verify all endpoints require authentication
2. Test role-based access (drivers can only see their data)
3. Verify file upload security (photo uploads)

### Data Validation Testing
1. Test SQL injection prevention
2. Verify input sanitization
3. Test file upload restrictions

## Integration Testing

### External Service Integration
1. **Google Maps API** (when implemented)
   - Test geocoding of addresses
   - Test route calculation
   - Test traffic data integration

### Payment Integration
1. Test payment flow for accepted offers
2. Verify Stripe integration for driver payouts

## Monitoring and Logging

### Key Metrics to Monitor
1. Driver registration success rate
2. Request-to-response conversion rate
3. Average response time for route calculations
4. Push notification delivery success rate
5. Database query performance

### Log Analysis
1. Check for errors in driver registration flow
2. Monitor route calculation API calls
3. Track push notification delivery failures

## Known Limitations

1. **Google Maps Integration**: Currently using placeholder data
2. **Payment Processing**: Basic implementation, needs enhancement
3. **Real-time Updates**: Limited to push notifications and SSE
4. **Driver Verification**: Minimal verification (phone + photo only)

## Troubleshooting Common Issues

### Driver Registration Issues
- **Photo upload fails**: Check file size < 5MB, valid image format
- **Form validation errors**: Ensure all required fields completed
- **Database errors**: Check migration ran successfully

### Request Creation Issues
- **Route calculation fails**: Check address format, API availability
- **Notification not received**: Verify device token registration
- **Database constraint errors**: Check foreign key relationships

### Dashboard Loading Issues
- **Driver profile not found**: Ensure driver registration completed
- **Empty request list**: Check request matching logic
- **Permission errors**: Verify user authentication and role

## Success Criteria

The driving services feature is considered successfully implemented when:

1. ✅ All high-priority test cases pass
2. ✅ No critical bugs in core user flows
3. ✅ Database integrity maintained
4. ✅ Push notifications working reliably
5. ✅ UI responsive and user-friendly
6. ✅ API endpoints secure and performant
7. 🔄 Google Maps integration (pending)
8. 🔄 Payment processing enhancement (pending)

## Next Steps

After basic testing is complete:

1. **Implement Google Maps API integration**
2. **Enhance payment processing for driver offers**
3. **Add real-time location tracking**
4. **Implement driver rating system**
5. **Add advanced filtering and search**
6. **Create admin panel for driving services management**

---

**Note**: This testing guide should be updated as new features are added and issues are discovered during testing.
